// 3 signals: every decision StockBot can make, as a map. fuse() is the port of src/signals/generator.py.
import { h, say, range, canvas, INK } from './kit.js';
import { fuse } from '../demos/stock.js';
export default function (root) {
  let s = 0, at = [.4, .3];
  const cv = canvas('A map of decisions. Left to right is the LSTM score, bottom to top is the trading agent.', () => paint(), 'terr__cv'), buy = h('b'), hold = h('b'), sell = h('b'), note = say();
  function paint() {
    const { g, W, H } = cv, n = 60, sx = W / n, sy = H / n, c = { BUY: 0, HOLD: 0, SELL: 0 }; g.clearRect(0, 0, W, H);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const r = fuse((i + .5) / n * 2 - 1, 1 - (j + .5) / n * 2, s); c[r.signal]++; g.globalAlpha = r.signal === 'HOLD' ? 1 : .35 + .65 * r.confidence; g.fillStyle = r.signal === 'BUY' ? INK : r.signal === 'SELL' ? '#fff' : 'rgb(10 10 12 / .14)'; g.fillRect(Math.round(i * sx), Math.round(j * sy), Math.round((i + 1) * sx) - Math.round(i * sx), Math.round((j + 1) * sy) - Math.round(j * sy)); } g.globalAlpha = 1;
    const x = (at[0] + 1) / 2 * W, y = (1 - at[1]) / 2 * H; g.strokeStyle = INK; g.lineWidth = 2; g.setLineDash([5, 5]); g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); g.setLineDash([]); g.beginPath(); g.arc(x, y, 9, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 4; g.stroke();
    const p = (k) => `${Math.round(c[k] / n / n * 100)}%`; buy.textContent = p('BUY'); hold.textContent = p('HOLD'); sell.textContent = p('SELL');
    const r = fuse(at[0], at[1], s); note.textContent = `${r.signal[0]}${r.signal.slice(1).toLowerCase()} at ${r.composite.toFixed(2)}, ${Math.round(r.confidence * 100)}% sure. Price model ${at[0].toFixed(2)}, trading agent ${at[1].toFixed(2)}, news ${s.toFixed(2)}.`;
  }
  const move = (e) => { const b = cv.el.getBoundingClientRect(); at = [Math.max(-1, Math.min(1, (e.clientX - b.left) / b.width * 2 - 1)), Math.max(-1, Math.min(1, 1 - (e.clientY - b.top) / b.height * 2))]; paint(); };
  cv.el.addEventListener('pointermove', move); cv.el.addEventListener('pointerdown', move); cv.el.tabIndex = 0;
  cv.el.addEventListener('keydown', (e) => { const d = { ArrowLeft: [-.05, 0], ArrowRight: [.05, 0], ArrowUp: [0, .05], ArrowDown: [0, -.05] }[e.key]; if (!d) return; e.preventDefault(); at = at.map((v, i) => Math.max(-1, Math.min(1, v + d[i]))); paint(); });
  const word = (v) => (v < -.6 ? 'terrible' : v < -.2 ? 'bad' : v <= .2 ? 'neutral' : v <= .6 ? 'good' : 'wonderful'), r = range('The news is', { min: -100, max: 100, value: 0 }, (v) => { s = v / 100; r.out.textContent = word(s); paint(); }); r.out.textContent = 'neutral';
  root.append(h('div', { class: 'terr' }, cv.el, h('span', { class: 'terr__x' }, 'Price model says it will rise'), h('span', { class: 'terr__y' }, 'Trading agent wants in')), h('div', { class: 'trio' }, h('p', {}, buy, ' buy, black'), h('p', {}, hold, ' hold, in between'), h('p', {}, sell, ' sell, white')), r.el, note);
}
