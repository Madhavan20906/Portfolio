// One dot per solved problem. The pointer parts them; a button gathers one site's dots to the front.
const SETS = [['CodeChef', 2500, '#5FE3A1'], ['LeetCode', 900, '#B7A2FF'], ['SkillRack', 500, '#FFA35C'], ['HackerRank', 200, '#6CC9FF']];
export default function init(cv, keys) {
  const g = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dots = SETS.flatMap(([k, n, c]) => Array.from({ length: n }, () => ({ k, c, x: 0, y: 0, hx: 0, hy: 0, vx: 0, vy: 0 })));
  let W = 0, H = 0, s = 6, on = null, px = -1e4, py = -1e4, raf = 0, seen = false, first = true;
  // fill column by column so each site is a solid block whose width is its share
  function home() {
    const rows = Math.max(1, Math.floor(H / s)), order = on ? [...dots].sort((a, b) => (b.k === on) - (a.k === on)) : dots;
    order.forEach((d, i) => { d.hx = Math.floor(i / rows) * s + s / 2; d.hy = (i % rows) * s + s / 2; });
  }
  function size() {
    const r = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth;
    s = W < 600 ? 5.6 : Math.min(9.5, Math.sqrt(W * 300 / dots.length)); const cols = Math.floor(W / s), rows = Math.ceil(dots.length / cols); H = rows * s;
    cv.style.height = `${H}px`; cv.width = W * r; cv.height = H * r; g.setTransform(r, 0, 0, r, 0, 0); home();
    if (first && !calm) dots.forEach((d) => { d.x = Math.random() * W; d.y = -Math.random() * H * 1.6; }); else dots.forEach((d) => { d.x = d.hx; d.y = d.hy; });
    draw(); wake();
  }
  function draw() { g.clearRect(0, 0, W, H); const q = s * .68; let c = ''; for (const d of dots) { const f = on && d.k !== on ? '#4A4A52' : d.c; if (f !== c) g.fillStyle = c = f; g.fillRect(d.x - q / 2, d.y - q / 2, q, q); } }
  function step() {
    let moving = false; const R = 64;
    for (const d of dots) {
      if (calm) { d.x = d.hx; d.y = d.hy; continue; }
      const dx = d.x - px, dy = d.y - py, q = dx * dx + dy * dy;
      if (q < R * R) { const l = Math.sqrt(q) || 1, f = (R - l) * .06; d.vx += dx / l * f; d.vy += dy / l * f; }
      d.vx = (d.vx + (d.hx - d.x) * .03) * .84; d.vy = (d.vy + (d.hy - d.y) * .03) * .84; d.x += d.vx; d.y += d.vy;
      if (Math.abs(d.vx) + Math.abs(d.vy) > .03) moving = true;
    }
    draw(); raf = moving && seen ? requestAnimationFrame(step) : 0;
  }
  const wake = () => { if (!raf && seen) raf = requestAnimationFrame(step); };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) { first = false; wake(); } }, { threshold: .15 }).observe(cv);
  cv.addEventListener('pointermove', (e) => { const r = cv.getBoundingClientRect(); px = e.clientX - r.left; py = e.clientY - r.top; wake(); });
  cv.addEventListener('pointerleave', () => { px = py = -1e4; wake(); });
  keys.forEach((b) => { b.setAttribute('aria-pressed', 'false'); b.addEventListener('click', () => { on = on === b.dataset.dot ? null : b.dataset.dot; keys.forEach((k) => k.setAttribute('aria-pressed', k.dataset.dot === on)); home(); wake(); }); });
  let w = 0; new ResizeObserver(() => { if (cv.clientWidth !== w) { w = cv.clientWidth; size(); } }).observe(cv);
}
