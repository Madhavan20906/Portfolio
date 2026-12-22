// Shared pieces for the exhibits: one interactive figure per project, each about one measured result.
export const calm = matchMedia('(prefers-reduced-motion: reduce)');
export const fmt = (n) => Math.round(n).toLocaleString('en');
export function h(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) k.startsWith('on') ? e.addEventListener(k.slice(2), v) : k.startsWith('aria-') ? e.setAttribute(k, String(v)) : v === true ? e.setAttribute(k, '') : v !== false && v != null && e.setAttribute(k, v);
  e.append(...kids.filter((k) => k != null));
  return e;
}
export const button = (text, onclick, solid) => h('button', { type: 'button', class: `btn btn--sm${solid ? ' btn--solid' : ''}`, onclick }, text);
export const say = (text = '') => h('p', { class: 'ex__say', 'aria-live': 'polite' }, text);
export function range(label, attrs, oninput) {
  const out = h('output', { class: 'slider-out' }), input = h('input', { type: 'range', ...attrs, oninput: () => oninput(+input.value) });
  const el = h('label', { class: 'field' }, h('span', {}, `${label} `, out), input);
  return { el, input, out };
}
/** A canvas that keeps its pixel size right and tells `draw` when to repaint. */
export function canvas(label, draw, cls = '') {
  const el = h('canvas', { class: `ex__cv ${cls}`, role: 'img', 'aria-label': label }), g = el.getContext('2d'), c = { el, g, W: 0, H: 0 };
  new ResizeObserver(() => {
    const d = Math.min(devicePixelRatio || 1, 2);
    if (!el.clientWidth) return;
    c.W = el.clientWidth; c.H = el.clientHeight; el.width = c.W * d; el.height = c.H * d; g.setTransform(d, 0, 0, d, 0, 0); draw(true);
  }).observe(el);
  return c;
}
/** requestAnimationFrame that only runs while `el` is on screen; return false from fn to stop. */
export function loop(el, fn) {
  let id = 0, last = 0;
  const step = (t) => { id = 0; const dt = Math.min(50, t - last); last = t; if (el.isConnected && fn(dt, t) !== false) id = requestAnimationFrame(step); };
  return { wake() { if (!id) { last = performance.now(); id = requestAnimationFrame(step); } }, stop() { cancelAnimationFrame(id); id = 0; } };
}
export const INK = '#0A0A0C';
