// Corrupt a real citation and watch Verity's match score fall. Ported from backend/app/pipeline/resolve/matcher.py.
import { h, say } from './kit.js';
const norm = (s) => s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}_\s]/gu, ' ').replace(/\s+/g, ' ').trim();
function lcs(a, b) { let p = new Array(b.length + 1).fill(0); for (const c of a) { const q = [0]; for (let j = 0; j < b.length; j++) q[j + 1] = c === b[j] ? p[j] + 1 : Math.max(p[j + 1], q[j]); p = q; } return p[b.length]; }
const ratio = (a, b) => (a.length + b.length ? 200 * lcs(a, b) / (a.length + b.length) : 100);
/** rapidfuzz.fuzz.token_set_ratio */
export function tokenSet(a, b) {
  const A = new Set(a.split(/\s+/).filter(Boolean)), B = new Set(b.split(/\s+/).filter(Boolean)); if (!A.size || !B.size) return 0;
  const by = (x) => x.sort().join(' '), both = [...A].filter((x) => B.has(x)), da = [...A].filter((x) => !B.has(x)), db = [...B].filter((x) => !A.has(x));
  if (both.length && (!da.length || !db.length)) return 100;
  const s = by(both), ab = by(da), ba = by(db), one = s ? `${s} ${ab}` : ab, two = s ? `${s} ${ba}` : ba;
  return s ? Math.max(ratio(one, two), ratio(s, one), ratio(s, two)) : ratio(ab, ba);
}
const surname = (n) => { n = n.trim(); const words = (n.includes(',') ? n.split(',')[0] : n).split(/\s+/).filter((w) => !/^(?:[A-Z]\.?-?){1,3}$/.test(w)); return (words.at(-1) ?? n).normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g, ''); };
const people = (s) => s.split(/\s*(?:;|&|\band\b)\s*/).map(surname).filter(Boolean);
export const REAL = { title: 'Long Short-Term Memory', authors: 'Hochreiter & Schmidhuber', year: '1997', venue: 'Neural Computation' };
export function judge(c, real = REAL) {
  const sim = (a, b) => (a && b ? tokenSet(norm(a), norm(b)) / 100 : 0), w = people(c.authors), f = people(real.authors);
  const au = w.length ? Math.min(1, w.reduce((s, x, i) => s + (f.includes(x) ? (i === 0 ? 2 : 1) : 0), 0) / (w.length + 1)) : .5;
  const cy = +c.year || null, dy = cy ? Math.abs(cy - +real.year) : null, yr = dy === null ? .5 : dy === 0 ? 1 : dy === 1 ? .5 : 0, ts = sim(c.title, real.title), ve = c.venue ? sim(c.venue, real.venue) : .5;
  const score = .55 * ts + .2 * au + .15 * yr + .1 * ve, first = w.length > 0 && !f.includes(w[0]), year = dy !== null && dy > 1, venue = !!c.venue && ve < .7;
  const verdict = score >= .85 ? (first || year || venue ? 'mismatch' : 'verified') : score >= .6 ? (first && (year || ts < .9) ? 'missing' : 'mismatch') : 'missing';
  return { score, verdict, wrong: [first && 'the author', year && 'the year', venue && 'the journal'].filter(Boolean) };
}
const LIES = [['Wrong year', { year: '2009' }], ['Wrong author', { authors: 'Bengio & LeCun' }], ['Wrong journal', { venue: 'Nature Medicine' }], ['Made-up title', { title: 'Deep Recurrent Attention for Clinical Forecasting' }]];
export default function (root) {
  const inputs = Object.fromEntries(Object.entries({ authors: 'Authors', year: 'Year', title: 'Title', venue: 'Journal' }).map(([k, label]) => [k, h('input', { type: 'text', 'aria-label': label, value: REAL[k], spellcheck: 'false', autocomplete: 'off', oninput: show })]));
  const needle = h('b'), stamp = h('strong', { class: 'cite__stamp' }), note = say(), on = new Set();
  const lies = LIES.map(([name, patch], i) => h('button', { type: 'button', class: 'chip', 'aria-pressed': 'false', onclick: () => { const add = !on.has(i); add ? on.add(i) : on.delete(i); for (const k of Object.keys(patch)) inputs[k].value = add ? patch[k] : REAL[k]; lies[i].setAttribute('aria-pressed', add); show(); } }, name));
  function show() {
    const r = judge(Object.fromEntries(Object.entries(inputs).map(([k, i]) => [k, i.value]))); needle.style.left = `${r.score * 100}%`; needle.dataset.v = r.score.toFixed(2);
    const t = { verified: 'Verified', mismatch: 'Details wrong', missing: 'Not found' }[r.verdict]; if (stamp.textContent !== t) { stamp.textContent = t; stamp.classList.remove('lands'); void stamp.offsetWidth; stamp.classList.add('lands'); }
    note.textContent = r.verdict === 'verified' ? 'A real paper, cited correctly. Now lie about it, with the buttons or by editing the text.' : r.verdict === 'mismatch' ? `The paper exists, but ${r.wrong.join(' and ') || 'the title'} ${r.wrong.length > 1 ? 'do' : 'does'} not match the record.` : 'Too far from any real record. Verity calls this likely fabricated.';
  }
  root.append(h('div', { class: 'cite' }, inputs.authors, inputs.year, inputs.title, inputs.venue), h('div', { class: 'chips' }, ...lies), h('div', { class: 'meter' }, h('i', { style: 'width:60%' }, 'Not found'), h('i', { style: 'width:25%' }, 'Details wrong'), h('i', { style: 'width:15%' }, 'Verified'), needle), h('div', { class: 'cite__out' }, stamp, note)); show();
}
