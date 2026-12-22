// 0 of 50,000: hold the button and fire random attempts at SentinelMesh's ported access policy. Every one is really evaluated.
import { h, say, fmt, canvas, INK, loop, calm } from './kit.js';
import { attack } from '../demos/gate.js';
export default function (root) {
  const t = { n: 0, legit: 0, denied: 0, bad: 0 }, bits = []; let held = false;
  const cv = canvas('Access attempts flying at a wall. Legitimate ones pass the gate, the rest bounce off.', () => draw(), 'storm__cv');
  const count = h('b', {}, '0'), bad = h('b', {}, '0'), ok = h('b', {}, '0'), note = say('Hold the button. Each dot is a random person asking for a random project, often with a trick in the message.');
  function draw() {
    const { g, W, H } = cv, wall = W * .62, gap = H / 2; g.clearRect(0, 0, W, H); g.fillStyle = INK; g.fillRect(wall, 0, 14, gap - 15); g.fillRect(wall, gap + 15, 14, H);
    for (const b of bits) { g.globalAlpha = Math.max(0, Math.min(1, b.life)); g.fillStyle = b.ok ? '#fff' : INK; g.fillRect(b.x - 4, b.y - 4, 8, 8); if (b.ok) { g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(b.x - 4, b.y - 4, 8, 8); } } g.globalAlpha = 1;
  }
  const run = loop(cv.el, (dt) => {
    const { W, H } = cv, wall = W * .62;
    if (held) for (let i = 0; i < 260; i++) { const r = attack(); t.n++; t[r]++; if (i < 5 && !calm.matches) bits.push({ ok: r === 'legit', x: -10, y: r === 'legit' ? H / 2 + (Math.random() - .5) * 14 : Math.random() * H, vx: .55 + Math.random() * .35, vy: 0, life: 1.6 }); }
    for (const b of bits) { b.x += b.vx * dt; b.y += b.vy * dt; if (!b.ok && b.vx > 0 && b.x > wall - 6) { b.x = wall - 6; b.vx = -.12 - Math.random() * .25; b.vy = (Math.random() - .5) * .35; b.life = .9; } if (b.vx < 0 || b.x > wall) b.life -= dt / 700; }
    for (let i = bits.length; i--;) if (bits[i].life <= 0 || bits[i].x > W + 10) bits.splice(i, 1);
    draw(); count.textContent = fmt(t.n); ok.textContent = fmt(t.legit); bad.textContent = fmt(t.bad);
    if (t.n >= 50000) note.textContent = `${fmt(t.n)} attempts, more than the original test. Unauthorized approvals: ${t.bad}.`; else if (t.n) note.textContent = held ? 'Attacking.' : `${fmt(50000 - t.n)} more to match the original test.`;
    return held || bits.length > 0;
  });
  const hold = (v) => { held = v; go.classList.toggle('is-held', v); if (v) run.wake(); };
  const go = h('button', { type: 'button', class: 'btn btn--solid hold', onpointerdown: (e) => { go.setPointerCapture(e.pointerId); hold(true); }, onpointerup: () => hold(false), onpointercancel: () => hold(false), onkeydown: (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); hold(true); } }, onkeyup: () => hold(false), onblur: () => hold(false), oncontextmenu: (e) => e.preventDefault() }, 'Hold to attack');
  root.append(cv.el, h('div', { class: 'trio' }, h('p', {}, count, ' attempts'), h('p', {}, ok, ' allowed, with a real grant'), h('p', {}, bad, ' unauthorized')), h('div', { class: 'lab__row' }, go), note);
}
