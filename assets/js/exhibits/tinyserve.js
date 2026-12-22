// 61.65% to 0.94%: squeeze the reserved memory until only real tokens are left. results/kv_waste-n1.json and -n4.json, block size 16.
import { h, say, fmt, canvas, INK, button } from './kit.js';
const RUNS = { 1: { naive: 2048000, paged: 792848, used: 785390 }, 4: { naive: 8192000, paged: 1624688, used: 1571969 } };
export default function (root) {
  let n = 1, pos = 0, strain = 0;
  const cv = canvas('A bar of GPU memory. The solid part holds real tokens; the striped part is reserved and empty.', () => paint(), 'squeeze__cv');
  const input = h('input', { type: 'range', min: 0, max: 1000, value: 0, 'aria-label': 'Squeeze the empty memory out', oninput: () => { pos = input.value / 1000; paint(); } });
  const big = h('b'), slots = h('span'), note = say();
  const reserved = () => { const r = RUNS[n]; return r.naive - (r.naive - r.paged) * Math.min(1, pos / .93); };
  function paint() {
    const r = RUNS[n], { g, W, H } = cv, now = reserved(), x = now / r.naive * W, u = r.used / r.naive * W; strain = Math.max(0, pos - .93) / .07;
    g.clearRect(0, 0, W, H); g.fillStyle = 'rgb(10 10 12 / .16)'; g.fillRect(0, 0, W, H);
    g.save(); g.beginPath(); g.rect(0, 0, x, H); g.clip(); g.fillStyle = '#fff'; g.fillRect(0, 0, x, H); g.strokeStyle = INK; g.lineWidth = 3; for (let i = -H; i < W; i += 12) { g.beginPath(); g.moveTo(i, H); g.lineTo(i + H, 0); g.stroke(); } g.restore();
    const wob = strain ? Math.sin(performance.now() / 18) * strain * 2 : 0; g.fillStyle = INK; g.fillRect(0, 0, Math.min(u, x), H); g.fillRect(x - 7 + wob, -4, 14, H + 8);
    g.fillStyle = '#fff'; g.fillRect(x - 1.5 + wob, H / 2 - 14, 3, 28);
    const waste = 100 * (now - r.used) / now; big.textContent = `${waste < 10 ? waste.toFixed(2) : waste.toFixed(1)}% empty`; slots.textContent = `${fmt(now)} slots reserved for ${fmt(r.used)} in use`;
    input.setAttribute('aria-valuetext', big.textContent);
    note.textContent = strain > .2 ? `It will not go further. What is left is the ragged end of each chat. Same work, ${(r.naive / r.paged).toFixed(2)}× less memory.` : pos < .02 ? (n === 1 ? 'The simple way reserves the longest possible answer for every chat. Drag the wall left.' : 'Four answers to each prompt. The simple way stores that prompt four times. Drag the wall left.') : pos >= .93 ? 'This is tinyserve, in blocks of 16.' : 'Squeezing out memory that no word ever used.';
  }
  const ones = [1, 4].map((k) => h('button', { type: 'button', class: 'chip', 'aria-pressed': k === 1, onclick: () => { n = k; pos = 0; input.value = 0; ones.forEach((b, i) => b.setAttribute('aria-pressed', [1, 4][i] === k)); paint(); } }, k === 1 ? 'One answer per prompt' : 'Four answers per prompt'));
  // the wall is on the right, so the hidden slider runs right to left
  root.append(h('div', { class: 'chips' }, ...ones), h('div', { class: 'squeeze' }, cv.el, input), h('p', { class: 'squeeze__out' }, big, slots), note);
}
