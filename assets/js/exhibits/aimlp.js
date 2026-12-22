// 12 algorithms on any data: paint a dataset and small versions of six of AIMLP's twelve train on it and compete.
import { h, say, button, canvas, INK } from './kit.js';
const mean = (a) => a.reduce((s, x) => s + x, 0) / (a.length || 1);
const gini = (p) => 2 * p * (1 - p);
function tree(D, w, depth, feats, rnd) {
  const W = w.reduce((s, x) => s + x, 0), pos = D.reduce((s, d, i) => s + d[2] * w[i], 0) / (W || 1);
  if (!depth || pos < 1e-9 || pos > 1 - 1e-9 || D.length < 3) return () => pos;
  let best = null;
  for (const f of feats === 1 ? [rnd() < .5 ? 0 : 1] : [0, 1]) {
    const idx = D.map((_, i) => i).sort((a, b) => D[a][f] - D[b][f]); let lw = 0, lp = 0;
    for (let k = 0; k < idx.length - 1; k++) { const i = idx[k]; lw += w[i]; lp += D[i][2] * w[i]; if (D[i][f] === D[idx[k + 1]][f]) continue; const rw = W - lw, q = lw * gini(lp / lw) + rw * gini((pos * W - lp) / rw); if (!best || q < best.q - 1e-12) best = { q, f, t: (D[i][f] + D[idx[k + 1]][f]) / 2 }; }
  }
  if (!best) return () => pos;
  const side = (s) => { const k = D.map((_, i) => i).filter((i) => (D[i][best.f] <= best.t) === s); return tree(k.map((i) => D[i]), k.map((i) => w[i]), depth - 1, feats, rnd); }, L = side(true), R = side(false);
  return (x) => (x[best.f] <= best.t ? L(x) : R(x));
}
const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
export const MODELS = {
  'Logistic regression'(D) { let a = 0, b = 0, c = 0; for (let k = 0; k < 400; k++) { let ga = 0, gb = 0, gc = 0; for (const [x, y, t] of D) { const e = 1 / (1 + Math.exp(-(a * (x - .5) + b * (y - .5) + c))) - t; ga += e * (x - .5); gb += e * (y - .5); gc += e; } const r = 12 / D.length; a -= r * ga; b -= r * gb; c -= r * gc * .3; } return (p) => 1 / (1 + Math.exp(-(a * (p[0] - .5) + b * (p[1] - .5) + c))); },
  'Nearest neighbours'(D) { return (p) => mean(D.map((d) => [(d[0] - p[0]) ** 2 + (d[1] - p[1]) ** 2, d[2]]).sort((a, b) => a[0] - b[0]).slice(0, 5).map((d) => d[1])); },
  'Naive Bayes'(D) { const fit = (t) => { const S = D.filter((d) => d[2] === t); return [S.length / D.length, ...[0, 1].map((f) => { const m = mean(S.map((d) => d[f])); return [m, mean(S.map((d) => (d[f] - m) ** 2)) + 1e-4]; })]; }, A = fit(1), B = fit(0), l = (M, p) => M[0] * [0, 1].reduce((s, f) => s * Math.exp(-((p[f] - M[f + 1][0]) ** 2) / 2 / M[f + 1][1]) / Math.sqrt(M[f + 1][1]), 1); return (p) => { const a = l(A, p), b = l(B, p); return a / (a + b || 1); }; },
  'Decision tree'(D) { return tree(D, D.map(() => 1), 12, 2); },
  'Random forest'(D) { const r = rng(42), T = Array.from({ length: 30 }, () => { const B = D.map(() => D[Math.floor(r() * D.length)]); return tree(B, B.map(() => 1), 9, 1, r); }); return (p) => mean(T.map((t) => t(p))); },
  AdaBoost(D) { let w = D.map(() => 1 / D.length); const T = []; for (let k = 0; k < 40; k++) { const s = tree(D, w, 1, 2), hit = D.map((d) => (s(d) >= .5 ? 1 : 0) === d[2]), e = Math.max(1e-6, w.reduce((a, x, i) => a + (hit[i] ? 0 : x), 0)); if (e >= .5) break; const a = .5 * Math.log((1 - e) / e); T.push([a, s]); w = w.map((x, i) => x * Math.exp(hit[i] ? -a : a)); const z = w.reduce((p, x) => p + x, 0); w = w.map((x) => x / z); } return (p) => (T.reduce((s, [a, t]) => s + a * (t(p) >= .5 ? 1 : -1), 0) >= 0 ? 1 : 0); },
};
/** Every third point is held back for scoring; the rest trains. */
export function compete(P) {
  const test = P.filter((_, i) => i % 3 === 2), train = P.filter((_, i) => i % 3 !== 2);
  if (P.length < 12 || new Set(train.map((d) => d[2])).size < 2 || new Set(test.map((d) => d[2])).size < 2) return null;
  return Object.entries(MODELS).map(([name, fit]) => { const f = fit(train); return { name, f, acc: mean(test.map((d) => ((f(d) >= .5 ? 1 : 0) === d[2] ? 1 : 0))) }; }).sort((a, b) => b.acc - a.acc);
}
const jig = (r, s) => (r() + r() + r() - 1.5) * s;
const SHAPES = { 'Two blobs': (r, t) => [.32 + t * .36 + jig(r, .22), .5 + jig(r, .4)], Ring: (r, t) => { const a = r() * 6.283, d = t ? .4 + jig(r, .06) : Math.sqrt(r()) * .22; return [.5 + Math.cos(a) * d, .5 + Math.sin(a) * d]; }, Checkers: (r, t) => { const a = r() < .5 ? 0 : 1, b = t ? 1 - a : a; return [.27 + a * .46 + jig(r, .2), .27 + b * .46 + jig(r, .2)]; } };
export const make = (name, seed = 7, n = 120) => { const r = rng(seed); return Array.from({ length: n }, (_, i) => [...SHAPES[name](r, i % 2), i % 2]); };
export default function (root) {
  let P = make('Ring'), brush = 1, rank = null, show = null, timer, custom = false;
  const cv = canvas('Your dataset. The shaded area is what the selected model believes.', () => paint(), 'paint__cv'), board = h('ol', { class: 'board' }), note = say();
  function paint() { const { g, W, H } = cv; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); if (show) { const n = 34, sx = W / n, sy = H / n; g.fillStyle = 'rgb(10 10 12 / .2)'; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (show.f([(i + .5) / n, (j + .5) / n]) >= .5) g.fillRect(Math.round(i * sx), Math.round(j * sy), Math.round((i + 1) * sx) - Math.round(i * sx), Math.round((j + 1) * sy) - Math.round(j * sy)); } for (const [x, y, t] of P) { g.beginPath(); g.arc(x * W, y * H, 5, 0, 7); g.fillStyle = t ? INK : '#fff'; g.fill(); g.strokeStyle = INK; g.lineWidth = 2; g.stroke(); } }
  function train() {
    rank = compete(P); show = rank && (rank.find((m) => m.name === show?.name && show.pinned) ?? rank[0]);
    board.replaceChildren(...(rank ?? []).map((m) => h('li', {}, h('button', { type: 'button', 'aria-pressed': m === show, onclick: () => { show = m; [...board.children].forEach((li) => li.firstChild.setAttribute('aria-pressed', li.firstChild.dataset.n === m.name)); paint(); } , 'data-n': m.name }, h('span', {}, m.name), h('i', { style: `width:${m.acc * 100}%` }), h('b', {}, `${Math.round(m.acc * 100)}%`)))));
    note.textContent = rank ? `${rank[1].acc === rank[0].acc ? `${rank.filter((m) => m.acc === rank[0].acc).length} models tie for first.` : `${rank[0].name} wins this one.`} ${rank.at(-1).name} comes last at ${Math.round(rank.at(-1).acc * 100)}%. Change the data and the order changes, which is why AIMLP tries them all.` : 'Paint at least a dozen points of both kinds.'; paint();
  }
  let down = false, at = [0, 0];
  const put = (e) => { const b = cv.el.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height; if (x < 0 || y < 0 || x > 1 || y > 1 || Math.hypot(x - at[0], y - at[1]) < .03) return; at = [x, y]; P.push([x, y, brush]); if (P.length > 400) P.shift(); custom = true; paint(); clearTimeout(timer); timer = setTimeout(train, 120); };
  cv.el.addEventListener('pointerdown', (e) => { down = true; at = [-1, -1]; cv.el.setPointerCapture(e.pointerId); put(e); }); cv.el.addEventListener('pointermove', (e) => down && put(e)); ['pointerup', 'pointercancel'].forEach((t) => cv.el.addEventListener(t, () => { down = false; }));
  const shapes = Object.keys(SHAPES).map((s) => button(s, () => { P = make(s, 1 + Math.floor(Math.random() * 9999)); train(); }));
  const pens = ['White', 'Black'].map((t, i) => h('button', { type: 'button', class: 'chip', 'aria-pressed': i === brush, onclick: () => { brush = i; pens.forEach((p, k) => p.setAttribute('aria-pressed', k === i)); } }, `${t} brush`));
  root.append(h('div', { class: 'paint' }, cv.el, board), h('div', { class: 'lab__row' }, ...pens, ...shapes, button('Empty', () => { P = []; train(); })), note, h('p', { class: 'ex__small' }, 'Small versions of six of the twelve, written for this page and scored on points they never saw. AIMLP uses scikit-learn, XGBoost, LightGBM and CatBoost.')); train();
}
