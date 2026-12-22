// The project workbench (one project on the bench at a time) and keyboard shortcuts.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };

const projects = $$('.bench');
const picks = $$('.picker a');
let current = 0;
export function show(p) {
  current = projects.indexOf(p);
  // until-found keeps the hidden projects reachable by the browser's own find-in-page
  projects.forEach((x) => { if (x === p) x.removeAttribute('hidden'); else x.setAttribute('hidden', 'until-found'); });
  picks.forEach((a, i) => (i === current ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  const list = $('.picker ul');
  if (list.scrollWidth > list.clientWidth) list.scrollTo({ left: picks[current].offsetLeft - 16 });
  dispatchEvent(new Event('scroll')); // lets main.js start this project's live panel
}
projects.forEach((p) => p.addEventListener('beforematch', () => show(p)));
function follow() {
  const target = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  const p = target && target.closest('.bench');
  if (!p) return;
  if (p.hasAttribute('hidden')) show(p);
  (target === p ? $('#work-top') : target).scrollIntoView();
}
show(projects[0]);
follow();
addEventListener('hashchange', follow);
addEventListener('load', () => requestAnimationFrame(follow)); // after the browser's own jump to the fragment
document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (a && a.hash === location.hash) follow(); });

export function shortcuts() {
  const sheet = $('[data-keys]'), enabled = $('[data-keys-on]');
  enabled.checked = store.get('keys') !== 'off';
  enabled.addEventListener('change', () => store.set('keys', enabled.checked ? 'on' : 'off'));
  $$('[data-keys-open]').forEach((b) => b.addEventListener('click', () => sheet.showModal()));
  sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.close(); });
  const go = (d) => { const p = projects[(current + d + projects.length) % projects.length]; location.hash = p.id; const t = $('.bench__title', p); t.tabIndex = -1; show(p); t.focus({ preventScroll: true }); };
  addEventListener('keydown', (e) => {
    if (!enabled.checked || e.ctrlKey || e.metaKey || e.altKey || $('dialog[open]') || e.target.closest('input, textarea, select')) return;
    const act = { j: () => go(1), k: () => go(-1), '/': () => { $('#map').scrollIntoView(); $('[data-ask]').focus({ preventScroll: true }); $('[data-ask]').select(); }, '?': () => sheet.showModal() }[e.key];
    if (act) { e.preventDefault(); act(); }
  });
}
