// Pure helpers, covered by _scripts/logic.test.mjs
export const step = (i, d, n) => (((i + d) % n) + n) % n;

const fold = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
/** 0 = no match. A whole-phrase match beats word starts, which beat scattered letters. */
export function fuzzy(query, text) {
  const q = fold(query), t = fold(text);
  const at = t.indexOf(q);
  if (at >= 0) return 1000 - Math.min(at, 400) - t.length / 100 + (at === 0 || t[at - 1] === ' ' ? 500 : 0);
  let i = -1, gaps = 0;
  for (const c of q.replace(/\s/g, '')) {
    const n = t.indexOf(c, i + 1);
    if (n < 0) return 0;
    if (i >= 0) gaps += n - i - 1;
    i = n;
  }
  return gaps > q.length ? 0 : 100 - gaps; // letters strewn across a sentence are not a match
}
