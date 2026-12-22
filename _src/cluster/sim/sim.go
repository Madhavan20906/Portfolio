// Package sim runs a cluster of the real Raft core from
// github.com/Madhavan20906/RaftKV inside a web page. Time, network and disks are
// simulated; elections, replication and commitment are RaftKV's own code.
//
// Everything is slowed down about ten times so that a person can follow it.
package sim

import (
	"math/bits"
	"math/rand"
	"strconv"

	"github.com/Madhavan20906/RaftKV/raft"
)

const (
	StepMs    = 10
	tickMs    = 40
	hopMs     = 90 // message travel time, plus up to hopJitter
	hopJitter = 60
	writeMs   = 125
	darkAfter = 500 // no acknowledged write for this long: the cluster is down
	keepLog   = 200 // entries between snapshots
)

// set is a bitmap of write ids. It is each node's whole state machine.
type set []uint64

func (s *set) add(id int) {
	for len(*s) <= id/64 {
		*s = append(*s, 0)
	}
	(*s)[id/64] |= 1 << (id % 64)
}
func (s set) bytes() []byte {
	b := make([]byte, 0, len(s)*8)
	for _, w := range s {
		for i := 0; i < 64; i += 8 {
			b = append(b, byte(w>>i))
		}
	}
	return b
}
func fromBytes(b []byte) set {
	s := make(set, len(b)/8)
	for i, v := range b {
		s[i/8] |= uint64(v) << (i % 8 * 8)
	}
	return s
}

// missing counts ids in s that are not in t.
func (s set) missing(t set) (n int) {
	for i, w := range s {
		if i < len(t) {
			w &^= t[i]
		}
		n += bits.OnesCount64(w)
	}
	return
}

type disk struct {
	hs   raft.HardState
	snap *raft.Snapshot
	ents []raft.Entry
}

func (d disk) clone() disk { return disk{d.hs, d.snap, append([]raft.Entry(nil), d.ents...)} }

type node struct {
	up       bool
	backAt   int
	nextTick int
	period   int
	cur, dur disk
	core     *raft.Core
	have     set
	applied  uint64
	inTerm   uint64 // term of the last entry applied
	snapAt   uint64
	waiting  map[uint64]pending
}

type pending struct {
	term uint64
	id   int
}

type packet struct {
	from, to, sent, due int
	msg                 raft.Message
}

type write struct{ id, tried int }

type Cluster struct {
	rng       *rand.Rand
	noSync    bool
	quiet     bool // no new writes, so replicas can catch up (tests only)
	downMs    int
	now       int
	nodes     []*node
	cut       [][]int
	net       []packet
	open      []write // written, not yet acknowledged
	nextID    int
	lastWrite int
	lastAck   int
	acked     set
	saved     int
	broken    string
	log       string
	logN      int
}

// New boots n nodes. A killed node restarts after downMs.
func New(n int, seed int64, noSync bool, downMs int) *Cluster {
	c := &Cluster{rng: rand.New(rand.NewSource(seed)), noSync: noSync, downMs: downMs, cut: make([][]int, n), nodes: make([]*node, n)}
	for i := range c.nodes {
		c.cut[i] = make([]int, n)
		c.nodes[i] = &node{period: tickMs - StepMs + StepMs*c.rng.Intn(3)}
	}
	for i := range c.nodes {
		c.boot(i)
	}
	for c.broken == "" && c.saved < 3 {
		c.Step()
	}
	return c
}

func (c *Cluster) say(s string) { c.log = s; c.logN++ }

func (c *Cluster) boot(i int) {
	n := c.nodes[i]
	n.cur = n.dur.clone()
	d := n.dur.clone()
	peers := make([]raft.NodeID, len(c.nodes))
	for p := range peers {
		peers[p] = raft.NodeID(p + 1)
	}
	n.core = raft.NewCore(raft.Config{ID: raft.NodeID(i + 1), Peers: peers, ElectionTick: 16, HeartbeatTick: 4,
		MaxInflight: 8, MaxEntriesPerMsg: 32, PreVote: true, CheckQuorum: true,
		Rand: rand.New(rand.NewSource(c.rng.Int63()))}, d.hs, d.snap, d.ents)
	n.have, n.applied, n.inTerm, n.snapAt, n.waiting, n.up = nil, 0, 0, 0, map[uint64]pending{}, true
	if d.snap != nil {
		n.have, n.applied, n.snapAt = fromBytes(d.snap.Data), d.snap.Index, d.snap.Index
	}
	n.nextTick = c.now + n.period
}

func (c *Cluster) severed(a, b int) bool { return c.cut[a][b] > c.now }
func (c *Cluster) Dark() bool            { return c.now-c.lastAck > darkAfter }

// Leader is the node with the newest claim to lead, or -1.
func (c *Cluster) Leader() int {
	best := -1
	for i, n := range c.nodes {
		if n.up && n.core.IsLeader() && (best < 0 || n.core.Term() > c.nodes[best].core.Term()) {
			best = i
		}
	}
	return best
}

func (c *Cluster) Step() {
	if c.broken != "" {
		return
	}
	defer func() { // an assertion inside Raft means its guarantees were broken
		if p := recover(); p != nil {
			c.broken = "Raft stopped: its own safety check failed"
		}
	}()
	c.now += StepMs
	for i, n := range c.nodes {
		if !n.up && c.now >= n.backAt {
			c.boot(i)
			c.say("up " + strconv.Itoa(i))
		}
		if n.up && c.now >= n.nextTick {
			n.nextTick += n.period
			n.core.Tick()
			c.drain(i)
		}
	}
	var due, keep []packet
	for _, p := range c.net {
		if p.due <= c.now {
			due = append(due, p)
		} else if !c.severed(p.from, p.to) {
			keep = append(keep, p)
		}
	}
	c.net = keep
	for _, p := range due {
		if n := c.nodes[p.to]; n.up && !c.severed(p.from, p.to) {
			n.core.Step(p.msg)
			c.drain(p.to)
		}
	}
	c.client()
}

func (c *Cluster) client() {
	if !c.quiet && c.now-c.lastWrite >= writeMs && len(c.open) < 64 {
		c.lastWrite = c.now
		c.open = append(c.open, write{c.nextID, -1 << 30})
		c.nextID++
	}
	l := c.Leader()
	if l < 0 {
		return
	}
	n := c.nodes[l]
	sent := false
	for i := range c.open {
		if c.now-c.open[i].tried < 900 {
			continue
		}
		idx, term, err := n.core.Propose([]byte(strconv.Itoa(c.open[i].id)))
		if err != nil {
			break
		}
		c.open[i].tried = c.now
		n.waiting[idx] = pending{term, c.open[i].id}
		sent = true
	}
	if sent {
		c.drain(l)
	}
}

func (c *Cluster) ack(id int) {
	for i, w := range c.open {
		if w.id == id {
			c.open = append(c.open[:i], c.open[i+1:]...)
			c.acked.add(id)
			c.saved++
			c.lastAck = c.now
			return
		}
	}
}

// drain handles a Ready in the order package raft requires: save, send, apply.
func (c *Cluster) drain(i int) {
	n := c.nodes[i]
	for n.up && n.core.HasReady() {
		rd := n.core.Ready()
		if rd.HardState != nil {
			n.cur.hs = *rd.HardState
		}
		if rd.Snapshot != nil {
			n.cur.snap, n.cur.ents = rd.Snapshot, nil
		}
		if len(rd.Entries) > 0 {
			k, first := 0, rd.Entries[0].Index
			for k < len(n.cur.ents) && n.cur.ents[k].Index < first {
				k++
			}
			n.cur.ents = append(n.cur.ents[:k:k], rd.Entries...)
		}
		if (rd.MustSync || rd.Snapshot != nil) && !c.noSync {
			n.dur = n.cur.clone()
		}
		for _, m := range rd.Messages {
			if to := int(m.To) - 1; !c.severed(i, to) {
				c.net = append(c.net, packet{i, to, c.now, c.now + hopMs + c.rng.Intn(hopJitter/StepMs+1)*StepMs, m})
			}
		}
		if s := rd.SoftState; s != nil && s.Role == raft.Leader {
			c.say("lead " + strconv.Itoa(i))
		}
		if rd.Snapshot != nil {
			n.have, n.applied, n.snapAt = fromBytes(rd.Snapshot.Data), rd.Snapshot.Index, rd.Snapshot.Index
		}
		for _, e := range rd.Committed {
			if e.Index <= n.applied {
				continue
			}
			n.applied, n.inTerm = e.Index, e.Term
			if len(e.Data) == 0 {
				continue
			}
			id, _ := strconv.Atoi(string(e.Data))
			n.have.add(id)
			if w, ok := n.waiting[e.Index]; ok {
				delete(n.waiting, e.Index)
				if w.term == e.Term {
					c.ack(w.id)
				}
			}
		}
		if n.applied >= n.snapAt+keepLog {
			if s, err := n.core.Compact(n.applied, n.have.bytes()); err == nil {
				n.snapAt = s.Index
				n.cur.snap = s
				k := 0
				for k < len(n.cur.ents) && n.cur.ents[k].Index <= s.Index {
					k++
				}
				n.cur.ents = append([]raft.Entry(nil), n.cur.ents[k:]...)
				if !c.noSync {
					n.dur = n.cur.clone()
				}
			}
		}
	}
}

// Kill is kill -9: memory is gone and only what reached the disk survives.
func (c *Cluster) Kill(i int) bool {
	if c.broken != "" || i < 0 || i >= len(c.nodes) || !c.nodes[i].up {
		return false
	}
	n := c.nodes[i]
	n.up, n.backAt, n.core, n.have, n.waiting = false, c.now+c.downMs, nil, nil, nil
	c.say("kill " + strconv.Itoa(i))
	return true
}

// Cut severs the cable between two nodes for ms milliseconds; 0 repairs it.
func (c *Cluster) Cut(a, b, ms int) {
	if a != b && a >= 0 && b >= 0 && a < len(c.nodes) && b < len(c.nodes) {
		c.cut[a][b], c.cut[b][a] = c.now+ms, c.now+ms
	}
}

// Lost counts acknowledged writes the current leader does not have. A new leader
// may still be applying its log, so ok is false until it has applied an entry
// from its own term, which is also when Raft lets it serve reads.
func (c *Cluster) Lost() (lost int, ok bool) {
	l := c.Leader()
	if l < 0 || c.nodes[l].inTerm != c.nodes[l].core.Term() {
		return 0, false
	}
	return c.acked.missing(c.nodes[l].have), true
}

// Agree reports whether every running node holds every acknowledged write.
func (c *Cluster) Agree() bool {
	for _, n := range c.nodes {
		if !n.up || c.acked.missing(n.have) > 0 {
			return false
		}
	}
	return true
}

// View is one frame as JSON, written by hand to keep the WebAssembly small.
func (c *Cluster) View() string {
	b := make([]byte, 0, 2048)
	num := func(v int) { b = strconv.AppendInt(b, int64(v), 10) }
	flag := func(k string, v bool) { b = append(b, `,"`+k+`":`...); b = strconv.AppendBool(b, v) }
	lost, sure := c.Lost()
	b = append(b, `{"leader":`...)
	num(c.Leader())
	b = append(b, `,"saved":`...)
	num(c.saved)
	b = append(b, `,"lost":`...)
	num(lost)
	flag("sure", sure)
	flag("dark", c.Dark())
	b = append(b, `,"broken":`...)
	b = strconv.AppendQuote(b, c.broken)
	b = append(b, `,"log":`...)
	b = strconv.AppendQuote(b, c.log)
	b = append(b, `,"logN":`...)
	num(c.logN)
	b = append(b, `,"nodes":[`...) // up, role, term, ms until restart
	for i, n := range c.nodes {
		if i > 0 {
			b = append(b, ',')
		}
		b = append(b, '[')
		if n.up {
			b = append(b, '1', ',')
			num(int(n.core.Status().Role))
			b = append(b, ',')
			num(int(n.core.Term()))
			b = append(b, `,0]`...)
		} else {
			b = append(b, `0,0,0,`...)
			num(n.backAt - c.now)
			b = append(b, ']')
		}
	}
	b = append(b, `],"net":[`...) // from, to, progress 0..100, kind (0 beat, 1 data, 2 vote)
	for i, p := range c.net {
		if i > 0 {
			b = append(b, ',')
		}
		k := 0
		switch p.msg.Type {
		case raft.MsgApp, raft.MsgSnap:
			k = 1
		case raft.MsgVote, raft.MsgVoteResp, raft.MsgPreVote, raft.MsgPreVoteResp:
			k = 2
		}
		b = append(b, '[')
		num(p.from)
		b = append(b, ',')
		num(p.to)
		b = append(b, ',')
		num((c.now - p.sent) * 100 / (p.due - p.sent))
		b = append(b, ',')
		num(k)
		b = append(b, ']')
	}
	b = append(b, `],"cuts":[`...)
	first := true
	for x := range c.cut {
		for y := x + 1; y < len(c.cut); y++ {
			if c.severed(x, y) {
				if !first {
					b = append(b, ',')
				}
				first = false
				b = append(b, '[')
				num(x)
				b = append(b, ',')
				num(y)
				b = append(b, ']')
			}
		}
	}
	return string(append(b, `]}`...))
}
