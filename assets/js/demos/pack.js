// The 1,000-request trace from tinyserve's bench/kv_waste.py (seed 0), re-run in the page.
// Block sizes 8, 16 and 32 give exactly the figures published in results/kv_waste-n1.json.
export default async function init(root) {
  const $ = (k) => root.querySelector(`[data-k="${k}"]`), cv = root.querySelector('canvas'), g = cv.getContext('2d');
  const T = await (await fetch(new URL('../../data/trace.json', import.meta.url))).json();
  const SIZES = [2048, 1024, 512, 256, 128, 64, 32, 16, 8], SLOTS = 32 * 2048, CELL = 8;
  const waste = (bs) => { let u = 0, r = 0; for (const t of T) { u += t; r += Math.ceil(t / bs) * bs; } return 100 * (r - u) / r; };
  function layout(bs) { const a = new Float32Array(SLOTS / CELL).fill(-1); let at = 0, n = 0; for (const t of T) { const r = Math.ceil(t / bs) * bs; if (at + r > SLOTS) break; for (let i = 0; i < r / CELL; i++) a[at / CELL + i] = i * CELL < t ? 1 + n % 2 : 0; at += r; n++; } return [a, n]; }
  let cur = null, raf = 0;
  function paint(a) { const W = cv.clientWidth, cols = W < 520 ? 128 : 256, rows = a.length / cols, s = W / cols, d = Math.min(devicePixelRatio || 1, 2); cv.width = W * d; cv.height = rows * s * d; cv.style.height = `${rows * s}px`; g.scale(d, d); g.fillStyle = '#fff'; g.fillRect(0, 0, W, rows * s);
    for (let i = 0; i < a.length; i++) { const x = i % cols * s, y = (i / cols | 0) * s; if (a[i] > 0) { g.fillStyle = a[i] === 1 ? '#0A0A0C' : '#1C8F5C'; g.fillRect(x, y, s + .4, s + .4); } else if (a[i] === 0 && (i + (i / cols | 0)) % 2) { g.fillStyle = '#C9C9D1'; g.fillRect(x, y, s * .55, s * .55); } } }
  function set() { const bs = SIZES[$('size').value], [a, n] = layout(bs), w = waste(bs), from = cur, t0 = performance.now(); cur = a; cancelAnimationFrame(raf);
    $('fit').textContent = n; $('waste').textContent = `${w < 1 ? w.toFixed(2) : w < 10 ? w.toFixed(1) : Math.round(w)}%`; $('label').textContent = `${bs.toLocaleString('en')} tokens`;
    $('say').textContent = bs === 2048 ? 'One big slab per chat, the simple way. Most of it is reserved for words that never arrive.' : bs > 32 ? 'Each chat now reserves only the blocks it has started to fill.' : bs === 32 ? 'The waste is now just the ragged end of each chat.' : bs === 16 ? 'What tinyserve uses. The same figure as its published benchmark.' : 'Tighter still, but twice as many blocks to look up for every word.';
    const step = (now) => { const k = Math.min(1, (now - t0) / 320), e = k * a.length | 0; paint(from && k < 1 ? a.map((x, i) => (i < e ? x : from[i])) : a); if (k < 1) raf = requestAnimationFrame(step); };
    if (from && !matchMedia('(prefers-reduced-motion: reduce)').matches) raf = requestAnimationFrame(step); else paint(a); }
  $('size').addEventListener('input', set); set();
  new ResizeObserver(() => cur && paint(cur)).observe(cv.parentElement);
}
