// The profile summary, at three lengths. Sentences are added in place, so the reader never starts over.
import { calm } from './exhibits/kit.js';
export default function init(root, toast) {
  const dial = root.querySelector('[data-dial]'), bits = [...root.querySelectorAll('[data-level]')], stops = [...root.querySelectorAll('[data-stop]')], words = root.querySelector('[data-words]');
  const text = () => [...root.querySelectorAll('.bio p')].map((p) => [...p.querySelectorAll('[data-level]')].filter((b) => !b.hidden).map((b) => b.textContent.trim()).join(' ')).filter(Boolean).join('\n\n');
  function set(v, first) {
    dial.value = v; stops.forEach((s) => s.classList.toggle('is-on', +s.dataset.stop === v)); dial.setAttribute('aria-valuetext', stops[v - 1].textContent);
    for (const b of bits) { const show = +b.dataset.level <= v; if (show === !b.hidden) continue; b.hidden = !show; if (show && !first && !calm.matches) b.animate([{ backgroundColor: '#D8CCFF', opacity: 0 }, { backgroundColor: '#D8CCFF', opacity: 1, offset: .3 }, { backgroundColor: 'transparent', opacity: 1 }], { duration: 1100, easing: 'ease-out' }); }
    root.querySelectorAll('.bio p').forEach((p) => { p.hidden = ![...p.children].some((b) => !b.hidden); });
    words.textContent = `${text().split(/\s+/).length} words`;
  }
  dial.addEventListener('input', () => set(+dial.value)); stops.forEach((s) => s.addEventListener('click', () => set(+s.dataset.stop)));
  root.querySelector('[data-copy-bio]').addEventListener('click', async () => { try { await navigator.clipboard.writeText(`Madhavan P\n${text()}\n${location.origin}${location.pathname}`); toast('Summary copied'); } catch { toast('Copy failed. Select the text instead.'); } });
  set(2, true);
}
