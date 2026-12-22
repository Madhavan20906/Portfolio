package sim

import (
	"math/rand"
	"testing"
)

// Torment a cluster with random kills and cuts, then let it heal and look for
// every write it ever acknowledged.
func torment(seed int64, n int, noSync bool) (c *Cluster, lost int) {
	c = New(n, seed, noSync, 2000)
	r := rand.New(rand.NewSource(seed))
	worst := 0
	for i := 0; i < 9000; i++ { // 90 simulated seconds
		if r.Intn(60) == 0 {
			c.Kill(r.Intn(n))
		}
		if r.Intn(60) == 0 {
			c.Cut(r.Intn(n), r.Intn(n), 2500)
		}
		c.Step()
		if l, ok := c.Lost(); ok {
			worst = max(worst, l)
		}
	}
	c.quiet = true
	for i := 0; i < 6000 && c.broken == "" && !c.Agree(); i++ {
		c.Step()
	}
	return c, worst
}

func TestNothingLost(t *testing.T) {
	for _, n := range []int{5, 9} {
		for s := int64(1); s <= 40; s++ {
			c, lost := torment(s, n, false)
			if lost > 0 || c.broken != "" || !c.Agree() || c.saved < 50 {
				t.Fatalf("n=%d seed=%d lost=%d broken=%q agree=%v saved=%d", n, s, lost, c.broken, c.Agree(), c.saved)
			}
		}
	}
}

// Without fsync the same treatment has to lose data, or the test above proves nothing.
func TestNoSyncLoses(t *testing.T) {
	bad := 0
	for s := int64(1); s <= 40; s++ {
		if c, lost := torment(s, 5, true); lost > 0 || c.broken != "" {
			bad++
		}
	}
	t.Logf("without fsync: %d of 40 runs lost data", bad)
	if bad < 20 {
		t.Fatal("the checker is too kind")
	}
}
