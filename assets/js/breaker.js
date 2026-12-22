// "Break this whole page": knock any block down and it comes back, like the systems on it.
import { calm } from './exhibits/kit.js';
const PARTS = 'h1, h2, h3, h4, p, dt, dd, li, pre, img, canvas, svg.hero__name, .btn, .chip, .instrument, .exhibit__num, .row';
const bar = document.querySelector('[data-breakbar]'), text = bar.querySelector('[data-breaksay]'), toggle = document.querySelector('[data-break]');
let on = false, hit = 0, back = 0; const down = new Set();
const report = () => { text.textContent = hit ? `${hit} knocked down, ${back} back up, 0 lost.` : 'Click anything. It gets back up.'; };
export function setBreaking(v) {
  on = v; document.documentElement.classList.toggle('is-breaking', on); bar.hidden = !on; toggle.setAttribute('aria-pressed', on); toggle.textContent = on ? 'Stop breaking it' : 'Break this whole page'; report();
}
export const isBreaking = () => on;
function smash(el, x) {
  if (down.has(el) || [...down].some((d) => d.contains(el) || el.contains(d))) return;
  const r = el.getBoundingClientRect(); if (!r.width) return;
  down.add(el); hit++; report();
  const lean = (r.left + r.width / 2 - x) / r.width, tilt = (lean || .1) * 26, ghost = document.createElement('div');
  ghost.className = 'ghost'; ghost.style.cssText = `left:${r.left + scrollX}px;top:${r.top + scrollY}px;width:${r.width}px;height:${r.height}px`; ghost.append(document.createElement('i')); document.body.append(ghost);
  const fall = el.animate([{ transform: 'none', opacity: 1 }, { transform: `translateY(-10px) rotate(${tilt * .15}deg)`, opacity: 1, offset: .15 }, { transform: `translateY(${Math.min(innerHeight, 420)}px) rotate(${tilt}deg)`, opacity: 0 }], { duration: calm.matches ? 1 : 620, easing: 'cubic-bezier(.4,0,.9,.6)', fill: 'forwards' });
  setTimeout(() => {
    ghost.remove(); fall.cancel(); down.delete(el); back++; report();
    if (!calm.matches) el.animate([{ transform: 'scale(.94)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.3,1.5,.5,1)' });
  }, 2200);
}
// capture phase, so links and buttons fall over instead of working
for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click']) addEventListener(type, (e) => {
  if (!on || bar.contains(e.target) || toggle.contains(e.target) || (type === 'click' && e.detail === 0)) return; // keyboard use still works
  e.preventDefault(); e.stopImmediatePropagation();
  if (type === 'click') { const el = e.target.closest?.(PARTS); if (el) smash(el, e.clientX); }
}, true);
toggle.addEventListener('click', () => setBreaking(!on));
bar.querySelector('[data-breakstop]').addEventListener('click', () => setBreaking(false));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && on) setBreaking(false); });
