// Ways to explore the page: project strips, engineer view, project rail, keyboard, and the name.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };

// --- project strips: one open at a time ---
const strips = $$('.strip');
const wide = matchMedia('(min-width: 900px)');
export function openStrip(strip) {
  strips.forEach((s) => {
    const on = s === strip;
    s.classList.toggle('is-open', on);
    $('button', s).setAttribute('aria-expanded', on);
    $('.strip__body', s).inert = !on;
  });
}
let hoverTimer;
strips.forEach((s, i) => {
  const b = $('button', s);
  b.addEventListener('click', () => openStrip(s));
  b.addEventListener('keydown', (e) => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    let n = i;
    do n = (n + d + strips.length) % strips.length; while (strips[n].inert);
    openStrip(strips[n]); $('button', strips[n]).focus();
  });
  s.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'mouse' || !wide.matches) return;
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(() => openStrip(s), 110); // long enough to cross the row without opening everything
  });
  s.addEventListener('pointerleave', () => clearTimeout(hoverTimer));
});
openStrip(strips[0]);

const filters = $$('[data-filter]');
export function filterStrips(tag) {
  filters.forEach((f) => f.setAttribute('aria-pressed', f.dataset.filter === tag));
  const hits = strips.filter((s) => { const on = !tag || s.dataset.tags.split(' ').includes(tag); s.classList.toggle('is-out', !on); s.inert = !on; return on; });
  if (!hits.some((s) => s.classList.contains('is-open'))) openStrip(hits[0]);
  $('[data-filter-count]').textContent = tag ? `${hits.length} of ${strips.length} projects` : `${strips.length} projects`;
}
filters.forEach((f) => f.addEventListener('click', () => filterStrips(f.dataset.filter)));

// --- current project: lights the rail, and is where j and k start from ---
const projects = $$('.bench');
const rail = $('.rail');
let current = -1;
const io = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) current = projects.indexOf(e.target);
  $$('a', rail).forEach((a, i) => (i === current ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
}, { rootMargin: '-45% 0px -50% 0px' });
projects.forEach((p) => io.observe(p));
new IntersectionObserver(([e]) => rail.classList.toggle('is-on', e.isIntersecting), { rootMargin: '-45% 0px -45% 0px' }).observe($('#work'));

// --- quick view / engineer view ---
const viewButtons = $$('[data-view-set]');
export function setView(view, say) {
  const anchor = projects[current];
  const before = anchor?.getBoundingClientRect().top;
  root.dataset.view = view;
  viewButtons.forEach((b) => b.setAttribute('aria-pressed', b.dataset.viewSet === view));
  $$('.receipt details').forEach((d) => { d.open = view === 'engineer'; });
  if (anchor) scrollBy({ top: anchor.getBoundingClientRect().top - before, behavior: 'instant' });
  store.set('view', view);
  say?.(view === 'engineer' ? 'Engineer view: notes and all sources open' : 'Quick view');
}
export const toggleView = (say) => setView(root.dataset.view === 'engineer' ? 'quick' : 'engineer', say);
if (store.get('view') === 'engineer') setView('engineer');

// --- single-key shortcuts, which can be switched off in the sheet ---
export function shortcuts(say) {
  const sheet = $('[data-keys]');
  const enabled = $('[data-keys-on]');
  enabled.checked = store.get('keys') !== 'off';
  enabled.addEventListener('change', () => store.set('keys', enabled.checked ? 'on' : 'off'));
  viewButtons.forEach((b) => b.addEventListener('click', () => setView(b.dataset.viewSet, say)));
  $$('[data-keys-open]').forEach((b) => b.addEventListener('click', () => sheet.showModal()));
  sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.close(); });
  const go = (d) => {
    const from = current < 0 ? (d > 0 ? -1 : 0) : current;
    const p = projects[Math.max(0, Math.min(projects.length - 1, from + d))];
    current = projects.indexOf(p);
    location.replace(`#${p.id}`); // main.js holds an anchor in place while panels above it load
    p.scrollIntoView();
    const t = $('.bench__title', p);
    t.tabIndex = -1; t.focus({ preventScroll: true });
  };
  addEventListener('keydown', (e) => {
    if (!enabled.checked || e.ctrlKey || e.metaKey || e.altKey || $('dialog[open]') || e.target.closest('input, textarea, select')) return;
    const act = { j: () => go(1), k: () => go(-1), e: () => toggleView(say), '/': () => $('[data-palette-open]').click(), '?': () => sheet.showModal() }[e.key];
    if (act) { e.preventDefault(); act(); }
  });
}

// --- the name answers the pointer: letters near it relax to a lighter weight (Archivo is a variable font) ---
const name = $('#hero-title');
if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
  const text = name.textContent;
  name.setAttribute('aria-label', text);
  const letters = [...text].map((c) => { const s = document.createElement('span'); s.textContent = c; s.ariaHidden = 'true'; return s; });
  name.replaceChildren(...letters);
  let mids, queued = false, x = 0;
  name.addEventListener('pointerenter', () => { mids = letters.map((l) => { const r = l.getBoundingClientRect(); return r.left + r.width / 2; }); });
  name.addEventListener('pointermove', (e) => {
    x = e.clientX;
    if (queued || calm.matches || !mids) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      const reach = innerWidth * 0.16;
      letters.forEach((l, i) => l.style.setProperty('--near', Math.max(0, 1 - Math.abs(x - mids[i]) / reach).toFixed(2)));
    });
  });
  name.addEventListener('pointerleave', () => letters.forEach((l) => l.style.setProperty('--near', 0)));
}
