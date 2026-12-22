// Two retrievers and rank fusion, small enough to read. Covered by _scripts/logic.test.mjs
const STOP = new Set('a an and any are as at be been by can could did do does for from has have he how i in into is it its know me my of on or our she that the their them they this to use used using under over than was we were what when where which who why will with model models production work worked you your about show tell experience'.split(' '));
const ALIAS = { postgres: ['postgresql'], k8s: ['kubernetes'], permission: ['access', 'authorization'], security: ['secured', 'access', 'adversarial'], secure: ['secured', 'access'], llms: ['llm'], multiagent: ['agents'], mobile: ['android'], tests: ['test'], testing: ['test', 'validated'], hallucination: ['deterministic', 'schema'], reliability: ['recovery', 'fault'], reliable: ['recovery', 'fault'], trading: ['backtester'], finance: ['trading'], monitoring: ['drifting', 'health'], drift: ['drifting'], mlops: ['mlflow'], search: ['retrieval'], rag: ['retrieval', 'qdrant'], education: ['chennai'], degree: ['chennai'], college: ['chennai'], cgpa: ['chennai'], gpa: ['cgpa'], hackathons: ['hackathon'], prize: ['won'], jailbreak: ['adversarial'], fullstack: ['mern'] };

export const words = (s) => (s.toLowerCase().match(/[a-z0-9]+(?:[.+#][a-z0-9+#]*)*/g) ?? []).map((w) => w.replace(/\.$/, ''));
const stem = (w) => (w.length > 4 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w);
export const terms = (s) => words(s).filter((w) => !STOP.has(w)).map(stem);
const grams = (w) => { const p = ` ${w} `; return new Set(Array.from({ length: p.length - 2 }, (_, i) => p.slice(i, i + 3))); };
const dice = (a, b) => { let n = 0; for (const g of a) if (b.has(g)) n++; return (2 * n) / (a.size + b.size); };

export function index(docs) {
  const toks = docs.map((d) => terms(d.t));
  const avg = toks.reduce((n, t) => n + t.length, 0) / docs.length;
  const df = new Map();
  toks.forEach((t) => new Set(t).forEach((w) => df.set(w, (df.get(w) ?? 0) + 1)));
  const vocab = new Map([...df.keys()].map((w) => [w, grams(w)]));
  const idf = (w) => Math.log(1 + (docs.length - (df.get(w) ?? 0) + 0.5) / ((df.get(w) ?? 0) + 0.5));

  const rank = (scores) => scores.map((s, i) => [s, i]).filter(([s]) => s > 0).sort((a, b) => b[0] - a[0] || a[1] - b[1]).map(([, i]) => i);
  const bm25 = (q) => rank(toks.map((t) => q.reduce((s, w) => {
    const f = t.filter((x) => x === w).length;
    return s + idf(w) * (f * 2.2) / (f + 1.2 * (0.25 + 0.75 * t.length / avg));
  }, 0)));
  // spelling-tolerant: each query word is matched to the closest words in the vocabulary by shared trigrams
  const fuzzy = (q) => {
    const near = q.map((w) => { const g = grams(w); return new Map([...vocab].map(([v, h]) => [v, dice(g, h)]).filter(([, d]) => d >= 0.6)); });
    return [rank(toks.map((t) => near.reduce((s, m) => s + Math.max(0, ...t.map((w) => (m.get(w) ?? 0) * idf(w))), 0))), near.flatMap((m) => [...m.keys()])];
  };
  return (text, k = 60) => {
    const base = terms(text);
    const q = [...new Set(base.flatMap((w) => [w, ...(ALIAS[w] ?? [])]).map(stem))];
    const a = bm25(q), [b, close] = fuzzy(q);
    const hits = docs.map((d, i) => {
      const kw = a.indexOf(i) + 1, fz = b.indexOf(i) + 1;
      return { i, kw, fz, score: (kw && 1 / (k + kw)) + (fz && 1 / (k + fz)) };
    }).filter((h) => h.score).sort((x, y) => y.score - x.score || x.i - y.i);
    return { hits, matched: new Set([...q, ...close]) };
  };
}

export function matchJob(text, patterns, absent) {
  return { found: Object.keys(patterns).filter((k) => patterns[k].test(text)), missing: Object.keys(absent).filter((k) => absent[k].test(text)) };
}
export { stem };
