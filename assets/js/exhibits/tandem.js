// 0% at 8 seconds, 86% at 30: Tandem's 93 held-out tasks, replayed at any deadline.
// The deadline each task type unlocks at was computed with the repo's own compilePolicy().
import { h, say, range, canvas, INK, loop, calm } from './kit.js';
export default async function (root) {
  const tasks = (await (await fetch(new URL('../../data/deadline.json', import.meta.url))).json()).map(([type, len, unlock, lp, cp, lms, cms]) => ({ type, len, unlock, lp, cp, lms, cms, x: 0, y: 0, tx: 0, ty: 0 }));
  const cv = canvas('93 tasks, each a square, sitting on the laptop or in the cloud', () => { place(); tasks.forEach((t) => { t.x = t.tx; t.y = t.ty; }); draw(); }, 'fly__cv');
  const dev = h('b'), pass = h('b'), wait = h('b'), note = say(); let sec = 8;
  const local = (t) => t.unlock && sec * 1000 >= t.unlock && t.lp;
  const ms = (t) => (t.unlock && sec * 1000 >= t.unlock ? (t.lp ? t.lms : t.lms + t.cms) : t.cms);
  function place() {
    const { W, H } = cv, half = W / 2, s = Math.max(9, Math.min(20, half * .8 / 11)), n = [0, 0], cols = Math.max(4, Math.floor(half * .84 / s));
    for (const t of tasks) { const side = local(t) ? 0 : 1, i = n[side]++; t.tx = side * half + half * .08 + (i % cols) * s + s / 2; t.ty = H - 14 - Math.floor(i / cols) * s - s / 2; t.s = s * .74; }
  }
  function draw() { const { g, W, H } = cv; g.clearRect(0, 0, W, H); g.fillStyle = INK; g.font = `900 ${W < 480 ? 24 : 32}px Poster, Impact`; g.fillText('On the laptop', W * .04, 30); g.fillText('In the cloud', W * .54, 30); g.fillRect(W / 2 - 1.5, 0, 3, H); g.fillRect(0, H - 6, W, 6); for (const t of tasks) g.fillRect(t.x - t.s / 2, t.y - t.s / 2, t.s, t.s); }
  const run = loop(cv.el, () => { let go = false; for (const t of tasks) { t.x += (t.tx - t.x) * (calm.matches ? 1 : .14); t.y += (t.ty - t.y) * (calm.matches ? 1 : .14); if (Math.abs(t.tx - t.x) + Math.abs(t.ty - t.y) > .4) go = true; } draw(); return go; });
  const r = range('How long can the user wait?', { min: 2, max: 40, value: 8 }, set);
  function set(v) {
    sec = v; r.out.textContent = `${v} seconds`; const on = tasks.filter(local).length, ok = tasks.filter((t) => (t.unlock && sec * 1000 >= t.unlock ? t.lp || t.cp : t.cp)).length, times = tasks.map(ms).sort((a, b) => a - b);
    dev.textContent = `${Math.round(on / tasks.length * 100)}%`; pass.textContent = `${Math.round(ok / tasks.length * 100)}%`; wait.textContent = `${(times[Math.floor(times.length / 2)] / 1000).toFixed(1)} s`;
    note.textContent = !on ? 'This laptop is too slow for live typing, so the policy sends everything to the cloud and says so.' : on / tasks.length > .8 ? 'Background work can wait, so most of it stays private and free on the laptop.' : 'Only the task types that proved they are quick enough move over.';
    place(); run.wake();
  }
  root.append(cv.el, h('div', { class: 'trio' }, h('p', {}, dev, ' stays on the laptop'), h('p', {}, pass, ' of answers pass'), h('p', {}, wait, ' typical wait')), r.el, note); place(); set(8);
}
