// Five nodes running RaftKV's own raft package. Crash them, slice the cables, or turn
// off fsync and watch it lose data.
import { loadRaft, drive, COLORS } from '../raft-loader.js';

export default async function init(root) {
  const cv = root.querySelector('canvas'), g = cv.getContext('2d'), out = (k) => root.querySelector(`[data-r="${k}"]`), msg = root.querySelector('[data-raft-msg]'), sync = root.querySelector('[data-raft-sync]');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, N = 5, C = [3, 5, 4, 1, 0].map((i) => COLORS[i]);
  let raft, id, v, P = [], R = 30, room = C[0], path = null, trail = [], quietUntil = 0;
  const say = (t, ms = 2200) => { msg.textContent = t; quietUntil = performance.now() + ms; };
  try { raft = await loadRaft(); } catch { say('The engine could not load. Reload the page to try again.', 1e9); return; }
  const boot = () => { id = raft.boot(N, 1 + Math.floor(Math.random() * 1e6), !sync.checked, 3500); };
  boot();
  let H = 0, W = 0;
  function size() {
    const d = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
    const r = Math.min(W * .4, H * .4); R = Math.max(24, Math.min(46, r * .27));
    P = [0, 1, 2, 3, 4].map((i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; return [W / 2 + Math.cos(a) * Math.min(r * 1.15, (W / 2 - R - 8) / .951), H / 2 + r * .08 + Math.sin(a) * r]; });
  }
  new ResizeObserver(() => { size(); if (v) draw(); }).observe(cv);
  const kill = (i) => { if (!v.nodes[i][0]) return; const led = v.leader === i; raft.kill(id, i); say(led ? `Node ${i + 1} was leading. The rest are voting.` : `Node ${i + 1} is down. It was not leading, so writes continue.`); };
  const cut = (a, b) => raft.cut(id, a, b, 3500);
  const cross = (a, b, c, d) => { const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; };
  const at = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('pointerdown', (e) => { const p = at(e), i = P.findIndex((q) => Math.max(Math.abs(q[0] - p[0]), Math.abs(q[1] - p[1])) < R + 6); if (i >= 0) kill(i); else { path = p; cv.setPointerCapture(e.pointerId); } });
  cv.addEventListener('pointermove', (e) => { if (!path) return; const p = at(e); if (Math.hypot(p[0] - path[0], p[1] - path[1]) < 6) return; for (let a = 0; a < N; a++) for (let b = a + 1; b < N; b++) if (cross(path, p, P[a], P[b])) { cut(a, b); say(`Cable from ${a + 1} to ${b + 1} cut. It is repaired in a few seconds.`); } path = p; trail.push([...p, performance.now()]); });
  ['pointerup', 'pointercancel'].forEach((t) => cv.addEventListener(t, () => { path = null; }));
  root.querySelector('[data-raft="lead"]').addEventListener('click', () => { if (v.leader >= 0) kill(v.leader); });
  root.querySelector('[data-raft="cut"]').addEventListener('click', () => { if (v.leader < 0) return; const l = v.leader; for (let i = 0; i < N; i++) if (i !== l) cut(l, i); say(`Node ${l + 1} is cut off. It cannot reach a majority, so the others replace it.`, 3000); });
  root.querySelector('[data-raft="all"]').addEventListener('click', () => { for (let i = 0; i < N; i++) raft.kill(id, i); say('Every node crashed at once. Only what reached the disks survives.', 3800); });
  sync.addEventListener('change', () => { boot(); say(sync.checked ? 'Every node now waits for its disk before it promises anything.' : 'Nodes now promise writes that never reached a disk. Crash all five.', 4000); });

  function draw() {
    const now = performance.now(), dark = v.dark, ink = dark ? '#F2F0EB' : '#0A0A0C', bg = dark ? '#0A0A0C' : room;
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    const isCut = new Set(v.cuts.map((c) => c.join()));
    g.strokeStyle = ink; g.lineWidth = 3;
    for (let a = 0; a < N; a++) for (let b = a + 1; b < N; b++) {
      const [x, y] = P[a], [X, Y] = P[b], c = isCut.has(`${a},${b}`); g.globalAlpha = c || (v.nodes[a][0] && v.nodes[b][0]) ? 1 : .22; g.beginPath();
      if (c) { g.moveTo(x, y); g.lineTo(x + (X - x) * .34, y + (Y - y) * .34); g.moveTo(X, Y); g.lineTo(X + (x - X) * .34, Y + (y - Y) * .34); } else { g.moveTo(x, y); g.lineTo(X, Y); }
      g.stroke();
    }
    g.globalAlpha = 1;
    if (!calm) for (const [f, t, p, k] of v.net) { const x = P[f][0] + (P[t][0] - P[f][0]) * p / 100, y = P[f][1] + (P[t][1] - P[f][1]) * p / 100, s = [3, 5, 7][k]; if (k === 2) { g.fillStyle = bg; g.fillRect(x - s, y - s, 2 * s, 2 * s); g.strokeRect(x - s, y - s, 2 * s, 2 * s); } else { g.fillStyle = ink; g.fillRect(x - s, y - s, 2 * s, 2 * s); } }
    g.textAlign = 'center';
    v.nodes.forEach((n, i) => {
      const [x, y] = P[i], own = dark ? C[i] : '#0A0A0C', lead = v.leader === i && !dark;
      g.fillStyle = !n[0] ? bg : lead ? '#0A0A0C' : dark ? '#0A0A0C' : '#fff'; g.fillRect(x - R, y - R, 2 * R, 2 * R);
      g.strokeStyle = own; g.lineWidth = 4; if (!n[0]) g.setLineDash([7, 6]); g.strokeRect(x - R, y - R, 2 * R, 2 * R); g.setLineDash([]);
      if (!n[0]) { g.fillStyle = own; g.fillRect(x - R, y + R - 6, 2 * R * (1 - n[3] / 3500), 6); } else { g.fillStyle = lead ? C[i] : own; g.font = `900 ${R * 1.5}px Poster, Impact`; g.fillText(i + 1, x, y + R * .54); }
    });
    trail = trail.filter((p) => now - p[2] < 150); g.strokeStyle = ink; for (let i = 1; i < trail.length; i++) { g.lineWidth = 7 * (1 - (now - trail[i][2]) / 150); g.beginPath(); g.moveTo(trail[i - 1][0], trail[i - 1][1]); g.lineTo(trail[i][0], trail[i][1]); g.stroke(); }
  }
  let shown = 0;
  size();
  drive(raft, () => id, cv, (x, now) => {
    v = x; if (!v.dark && v.leader >= 0) room = C[v.leader]; draw();
    if (now - shown < 120) return; shown = now;
    out('lead').textContent = v.leader < 0 || v.dark ? 'none' : v.leader + 1;
    out('term').textContent = Math.max(...v.nodes.map((n) => n[2]));
    out('saved').textContent = v.saved.toLocaleString('en');
    if (v.sure || v.broken) out('lost').textContent = v.broken ? 'broken' : v.lost.toLocaleString('en');
    out('lost').parentElement.classList.toggle('is-bad', v.lost > 0 || !!v.broken);
    if (v.broken) say(`${v.broken}. That is what skipping fsync does. Turn it back on to start again.`, 1e6);
    else if (v.sure && v.lost && now > quietUntil) msg.textContent = `It promised ${v.saved.toLocaleString('en')} writes and lost ${v.lost.toLocaleString('en')}. That is what fsync prevents.`;
    else if (now > quietUntil) msg.textContent = v.dark ? 'No leader can reach a majority, so nothing is written.' : 'Click a node to crash it. Drag across a cable to cut it.';
  });
}
