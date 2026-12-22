// Page chrome: reading progress, active section, Ctrl+K palette, tabs, skills filter, copy.
// Each instrument's code loads only when it nears the viewport.

import { fuzzy } from './util.js';
import { setView, shortcuts, filterStrips } from './explore.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// --- reading progress + bar rule: tells you where you are in a long page ---
const bar = $('.bar');
const progress = $('.progress');
let ticking = false;
function onScroll() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    const h = document.documentElement.scrollHeight - innerHeight;
    progress.style.setProperty('--p', h > 0 ? (scrollY / h).toFixed(4) : 0);
    bar.classList.toggle('is-scrolled', scrollY > 8);
    checkInstruments(); // hoisted; runs after the module has finished evaluating
    ticking = false;
  });
}
addEventListener('scroll', onScroll, { passive: true });
onScroll();

// --- active section in the nav ---
const navLinks = new Map($$('.bar__nav a[href^="#"]').map((a) => [a.getAttribute('href').slice(1), a]));
const sectionIO = new IntersectionObserver((entries) => {
  for (const e of entries) {
    const link = navLinks.get(e.target.id);
    if (link && e.isIntersecting) {
      navLinks.forEach((l) => l.removeAttribute('aria-current'));
      link.setAttribute('aria-current', 'true');
    }
  }
}, { rootMargin: '-45% 0px -50% 0px' });
navLinks.forEach((_, id) => { const s = document.getElementById(id); if (s) sectionIO.observe(s); });

// --- toast ---
const toastEl = $('[data-toast]');
let toastTimer;
function toast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('is-on'), 1800);
}

// --- copy email ---
$$('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(b.dataset.copy); toast('Email address copied'); }
  catch { toast('Copy failed. Select the address instead.'); }
}));

// --- tabs (WAI-ARIA pattern, arrow keys move between tabs) ---
$$('[role="tablist"]').forEach((list) => {
  const tabs = $$('[role="tab"]', list);
  const select = (t) => {
    tabs.forEach((x) => {
      const on = x === t;
      x.setAttribute('aria-selected', on);
      x.tabIndex = on ? 0 : -1;
      document.getElementById(x.getAttribute('aria-controls')).hidden = !on;
    });
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(t));
    t.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      const n = tabs[(i + d + tabs.length) % tabs.length];
      select(n); n.focus();
    });
  });
});

// --- skills: which projects use this? ---
const names = { sentinelmesh: 'SentinelMesh', 'grant-guardian': 'Grant Guardian', proofpilot: 'ProofPilot', copilot: 'Enterprise AI OS Copilot', aimlp: 'AIMLP', voice: 'Hybrid voice assistant', stockbot: 'StockBot', experience: 'Internship work' };
const skillsOut = $('[data-skills-out]');
const segs = $$('[data-seg]');
const chips = $$('[data-skills] .chip');
let picked = null;
function showSkill(chip) {
  const ids = chip ? chip.dataset.uses.split(',').filter(Boolean) : [];
  segs.forEach((s) => { const on = ids.includes(s.dataset.seg); s.classList.toggle('is-on', on); s.firstChild.tabIndex = on ? 0 : -1; });
  const shown = ids.filter((id) => id !== 'experience').map((id) => names[id]);
  if (ids.includes('experience')) shown.push('internship work');
  skillsOut.textContent = !chip ? 'Choose a skill to see where I used it.'
    : shown.length ? `${chip.textContent}: ${shown.join(', ')}.` : `${chip.textContent}: on my resume, but not used by a project shown here.`;
}
function pickSkill(chip) {
  picked = chip;
  chips.forEach((c) => c.setAttribute('aria-pressed', c === chip));
  showSkill(chip);
}
chips.forEach((chip) => {
  chip.addEventListener('click', () => pickSkill(chip === picked ? null : chip));
  chip.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') showSkill(chip); });
  chip.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') showSkill(picked); });
});
chips.forEach((c) => c.setAttribute('aria-pressed', 'false'));

// --- command palette: jump anywhere from the keyboard ---
const dlg = $('[data-palette]');
const q = $('[data-palette-q]');
const list = $('[data-palette-list]');
const targets = [
  ['Try the access policy', 'gate', 'demo'], ['SentinelMesh', 'sentinelmesh', 'project'], ['Grant Guardian', 'grant-guardian', 'project'],
  ['ProofPilot', 'proofpilot', 'project'], ['Enterprise AI OS Copilot', 'copilot', 'project'], ['AIMLP', 'aimlp', 'internship'],
  ['Hybrid voice assistant', 'voice', 'internship'], ['StockBot', 'stockbot', 'internship'], ['Experience', 'experience', 'section'],
  ['Overview', 'overview', 'section'], ['Skills', 'skills', 'section'], ['Recognition', 'recognition', 'section'], ['Contact', 'contact', 'section'],
  ['Resume (PDF)', '/resume/Madhavan-P-Resume.pdf', 'file'], ['GitHub profile', 'https://github.com/Madhavan20906', 'link'],
  ['Engineer view', () => setView('engineer', toast), 'view'], ['Quick view', () => setView('quick', toast), 'view'],
  ['Copy email address', () => $('[data-copy]').click(), 'action'], ['Keyboard shortcuts', () => $('[data-keys]').showModal(), 'action'],
  ...$$('[data-filter]').filter((f) => f.dataset.filter).map((f) => [`Show projects: ${f.textContent}`, () => { filterStrips(f.dataset.filter); $('#overview').scrollIntoView(); }, 'filter']),
  ...chips.map((c) => [c.textContent, () => { pickSkill(c); $('#skills').scrollIntoView(); }, 'skill']),
];
shortcuts(toast);
let active = 0;
function renderPalette() {
  const term = q.value.trim();
  const hits = term ? targets.map((t) => [fuzzy(term, t[0]), t]).filter(([s]) => s).sort((a, b) => b[0] - a[0]).map(([, t]) => t) : targets.slice(0, 15);
  active = Math.min(active, Math.max(hits.length - 1, 0));
  list.replaceChildren(...hits.map(([t, href, kind], i) => {
    const li = document.createElement('li');
    const a = document.createElement('a');
    const run = typeof href === 'function' && href;
    if (run) href = '#';
    a.href = href.startsWith('/') || href.startsWith('http') ? href : '#' + href;
    if (href.startsWith('http') || href.endsWith('.pdf')) { a.target = '_blank'; a.rel = 'noopener'; }
    a.innerHTML = '<span></span><small></small>';
    a.firstChild.textContent = t; a.lastChild.textContent = kind;
    if (i === active) a.classList.add('is-active');
    a.addEventListener('click', (e) => { dlg.close(); if (run) { e.preventDefault(); run(); } });
    li.append(a);
    return li;
  }));
  if (!hits.length) { const li = document.createElement('li'); li.textContent = 'Nothing matches.'; li.style.padding = '10px 12px'; list.append(li); }
}
function openPalette() { q.value = ''; active = 0; renderPalette(); dlg.showModal(); q.focus(); }
$$('[data-palette-open]').forEach((b) => b.addEventListener('click', openPalette));
addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); dlg.open ? dlg.close() : openPalette(); }
});
q.addEventListener('input', () => { active = 0; renderPalette(); });
q.addEventListener('keydown', (e) => {
  const links = $$('a', list);
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    active = (active + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % Math.max(links.length, 1);
    renderPalette();
    $$('a', list)[active]?.scrollIntoView({ block: 'nearest' });
  } else if (e.key === 'Enter' && links[active]) {
    e.preventDefault(); links[active].click();
  }
});
dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });

// --- instruments load on approach ---
const demos = { gate: 'gate', guardian: 'guardian', 'proofpilot-lab': 'proofpilot', 'rrf-lab': 'rrf', 'drift-lab': 'drift', 'voice-lab': 'voice', 'stock-lab': 'stock' };
const started = new Set();
function start(el) {
  if (started.has(el.id)) return;
  started.add(el.id);
  import(`./demos/${demos[el.id]}.js`).then((m) => { m.default(el); realign(); }).catch((err) => {
    const note = document.createElement('p');
    note.className = 'instrument__note';
    note.textContent = 'This instrument failed to load. Reload the page to try again.';
    el.querySelector('.instrument__body').append(note);
    console.error(err);
  });
}
const instruments = Object.keys(demos).map((id) => document.getElementById(id)).filter(Boolean);
// start any instrument that is near the viewport or already scrolled past
// (a jump or a fast fling can skip straight over one, which an observer would miss)
function checkInstruments() {
  for (const el of instruments) if (!started.has(el.id) && el.getBoundingClientRect().top < innerHeight + 400) start(el);
}

requestAnimationFrame(checkInstruments); // after first layout, not forcing one during script

// Instruments above an anchor grow when they render and push the target down.
// Until the visitor scrolls on their own, keep the anchor in place.
let anchorHeld = !!location.hash;
function realign() {
  const t = anchorHeld && document.getElementById(location.hash.slice(1));
  if (t) t.scrollIntoView({ block: 'start', behavior: 'instant' });
}
addEventListener('hashchange', () => { anchorHeld = true; checkInstruments(); });
['wheel', 'touchstart', 'pointerdown'].forEach((t) => addEventListener(t, () => { anchorHeld = false; }, { passive: true }));
addEventListener('keydown', (e) => { if (!e.ctrlKey && !e.metaKey && e.key !== 'Enter') anchorHeld = false; });

