// The project index: rows that open in place, one at a time, plus keyboard shortcuts.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };

const projects = $$('.bench');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const bodyOf = (p) => $('.bench__body', p), rowOf = (p) => $('[data-row]', p);
let current = -1;
/** Opens project p and closes the others; pass null to close everything. */
export function show(p, animate = false) {
  current = projects.indexOf(p);
  for (const x of projects) {
    const on = x === p, was = x.classList.contains('is-open');
    x.classList.toggle('is-open', on);
    rowOf(x).setAttribute('aria-expanded', on);
    // until-found keeps closed projects reachable by the browser's own find-in-page
    if (on) bodyOf(x).removeAttribute('hidden'); else bodyOf(x).setAttribute('hidden', 'until-found');
    if (on && !was && animate && !calm.matches) bodyOf(x).animate([{ height: 0 }, { height: `${Math.min(bodyOf(x).scrollHeight, innerHeight)}px` }], { duration: 260, easing: 'cubic-bezier(.2,.7,.2,1)' });
  }
  dispatchEvent(new Event('scroll')); // lets main.js start this project's live panel
}
projects.forEach((p) => {
  p.addEventListener('beforematch', () => show(p));
  rowOf(p).addEventListener('click', (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    const row = rowOf(p), before = row.getBoundingClientRect().top, open = p.classList.contains('is-open');
    show(open ? null : p, true);
    // a longer project closing above must not move the row you just pressed
    scrollBy({ top: row.getBoundingClientRect().top - before, behavior: 'instant' });
    history.replaceState(null, '', open ? '#work' : `#${p.id}`);
    if (!open) p.scrollIntoView({ behavior: calm.matches ? 'instant' : 'smooth', block: 'start' });
  });
});
function follow() {
  const target = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  const p = target && target.closest('.bench');
  if (!p) return;
  p.classList.remove('is-out'); p.closest('.group').classList.remove('is-out');
  if (!p.classList.contains('is-open')) show(p);
  target.scrollIntoView();
}
show(projects[0]);
follow();
addEventListener('hashchange', follow);
addEventListener('load', () => requestAnimationFrame(follow)); // after the browser's own jump to the fragment
document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]:not([data-row])'); if (a && a.hash === location.hash) follow(); });

export function shortcuts(breakPage) {
  const sheet = $('[data-keys]'), enabled = $('[data-keys-on]');
  enabled.checked = store.get('keys') !== 'off';
  enabled.addEventListener('change', () => store.set('keys', enabled.checked ? 'on' : 'off'));
  $$('[data-keys-open]').forEach((b) => b.addEventListener('click', () => sheet.showModal()));
  sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.close(); });
  const go = (d) => { let i = current; do i = (i + d + projects.length) % projects.length; while (projects[i].classList.contains('is-out')); const p = projects[i]; history.replaceState(null, '', `#${p.id}`); show(p); p.scrollIntoView({ behavior: 'instant' }); rowOf(p).focus({ preventScroll: true }); };
  addEventListener('keydown', (e) => {
    if (!enabled.checked || e.ctrlKey || e.metaKey || e.altKey || $('dialog[open]') || e.target.closest('input, textarea, select')) return;
    const act = { b: breakPage, j: () => go(1), k: () => go(-1), '/': () => { $('#map').scrollIntoView(); $('[data-ask]').focus({ preventScroll: true }); $('[data-ask]').select(); }, '?': () => sheet.showModal() }[e.key];
    if (act) { e.preventDefault(); act(); }
  });
}
