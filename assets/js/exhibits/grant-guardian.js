// 6.25 times faster: 25 references at equal delay take 25 turns for one worker and 4 turns for eight.
import { h, say, range, calm, button } from './kit.js';
const REFS = 25;
export default function (root) {
  let k = 8, timer;
  const lane = (cls) => { const cells = Array.from({ length: REFS }, () => h('i')), name = h('span'), out = h('b'); return { cells, name, out, el: h('div', { class: `lane ${cls}` }, h('p', {}, name, out), h('div', {}, ...cells)) }; };
  const one = lane(''), many = lane('lane--many'), note = say();
  const turns = (w) => Math.ceil(REFS / w);
  const speed = () => { const s = REFS / turns(k); return `${Number.isInteger(s) ? s : s.toFixed(2)}×`; };
  const idle = () => { clearInterval(timer); go.disabled = false; [one, many].forEach((l) => { l.cells.forEach((c) => { c.className = ''; }); l.out.textContent = ''; }); };
  const r = range('Workers', { min: 1, max: 25, value: 8 }, (v) => { k = v; idle(); label(); });
  function label() { r.out.textContent = k; one.name.textContent = '1 worker'; many.name.textContent = k === 1 ? '1 worker' : `${k} workers`; note.textContent = k === 8 ? `Grant Guardian uses 8: ${turns(8)} turns instead of ${REFS}, which is ${speed()} faster.` : `${k} ${k === 1 ? 'worker needs' : 'workers need'} ${turns(k)} turns instead of ${REFS}: ${speed()}${k > 8 ? '. Public registries slow down or block callers this eager.' : ''}`; }
  function race() {
    idle(); go.disabled = true; let t = 0;
    const paint = (l, w) => { l.cells.forEach((c, i) => { const at = Math.floor(i / w); c.className = at < t ? 'is-done' : at === t ? 'is-now' : ''; }); const done = turns(w); if (t >= done) l.out.textContent = `done in ${done} ${done === 1 ? 'turn' : 'turns'}`; };
    const step = () => { paint(one, 1); paint(many, k); if (t++ >= REFS) idleEnd(); };
    const idleEnd = () => { clearInterval(timer); go.disabled = false; label(); };
    step(); timer = setInterval(step, calm.matches ? 40 : 210);
  }
  const go = button('Start the race', race, true);
  label(); root.append(one.el, many.el, r.el, h('div', { class: 'lab__row' }, go), note);
}
