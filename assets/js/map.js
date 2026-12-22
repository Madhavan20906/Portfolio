// The evidence map: a query, two retrievers, and wires from skills to the projects that prove them.
import { docs, patterns, absent } from './corpus.js';
import { index, matchJob, stem } from './retrieve.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

const root = $('#map'), wiring = $('[data-wiring]'), svg = $('.wires'), box = $('[data-ask]'), out = $('[data-hits]'), head = $('[data-answer]'), stats = $('[data-stats]'), share = $('[data-share]'), role = $('[data-role]');
const skills = $$('[data-uses]', root), nodes = $$('[data-node]', root), examples = $$('[data-example]', root);
const nodeOf = Object.fromEntries(nodes.map((n) => [n.dataset.node, n]));
const label = (id) => nodeOf[id]?.textContent ?? { recognition: 'Recognition', education: 'Education' }[id];
const uses = (s) => s.dataset.uses.split(',').filter(Boolean);
const search = index(docs);

// --- wires ---
const wires = [];
skills.forEach((s) => uses(s).forEach((id) => {
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('pathLength', 1);
  svg.append(path);
  wires.push({ s, id, path });
}));
function route() {
  if (getComputedStyle(svg).display === 'none') return;
  const o = wiring.getBoundingClientRect();
  const rect = new Map([...skills, ...nodes].map((n) => [n, n.getBoundingClientRect()])); // read everything, then write
  svg.setAttribute('viewBox', `0 0 ${o.width} ${o.height}`);
  // spread the ends along each project's edge so wires do not pile onto one point
  for (const n of nodes) for (const left of [true, false]) {
    const r = rect.get(n);
    const mine = wires.filter((w) => w.id === n.dataset.node && (rect.get(w.s).left < r.left) === left).sort((a, b) => rect.get(a.s).top - rect.get(b.s).top);
    mine.forEach((w, i) => {
      const a = rect.get(w.s), y1 = a.top + a.height / 2 - o.top, y2 = r.top - o.top + r.height * (i + 1) / (mine.length + 1);
      const x1 = (left ? a.right : a.left) - o.left, x2 = (left ? r.left : r.right) - o.left, m = (x1 + x2) / 2;
      w.path.setAttribute('d', `M${x1} ${y1}C${m} ${y1} ${m} ${y2} ${x2} ${y2}`);
    });
  }
}
let state = { skills: new Set(), nodes: new Set() };
function paint(s) {
  const busy = s.skills.size + s.nodes.size > 0;
  wiring.classList.toggle('is-lit', busy);
  skills.forEach((x) => x.classList.toggle('is-on', s.skills.has(x)));
  nodes.forEach((x) => x.classList.toggle('is-on', s.nodes.has(x.dataset.node)));
  wires.forEach((w) => { const on = s.skills.has(w.s) && s.nodes.has(w.id) && (!s.only || s.only === w.id); if (on && !w.path.classList.contains('is-on')) svg.append(w.path); w.path.classList.toggle('is-on', on); });
}
const light = (s) => { state = s; paint(s); };
const ofSkill = (s) => ({ skills: new Set([s]), nodes: new Set(uses(s)) });
const ofNode = (id) => ({ skills: new Set(skills.filter((s) => uses(s).includes(id))), nodes: new Set([id]) });

// --- answers ---
const cards = docs.map((d) => {
  const li = el('li', 'hit');
  const top = el('p', 'hit__top');
  const a = el('a', 'hit__proj', label(d.p)); a.href = d.p === 'education' ? '#experience' : `#${d.p}`;
  top.append(a, el('span', 'hit__rank'));
  const text = el('p', 'hit__text');
  const src = el('p', 'hit__src', 'Source: ');
  const link = el('a', '', d.src); link.href = d.href; link.target = '_blank'; link.rel = 'noopener';
  link.append(el('span', 'sr', ' (opens in new tab)'));
  src.append(link);
  li.append(top, text, src);
  return li;
});
function mark(target, text, matched) {
  target.replaceChildren(...text.split(/([A-Za-z0-9][A-Za-z0-9.+#]*)/).map((part, i) => (i % 2 && matched.has(stem(part.toLowerCase().replace(/\.$/, ''))) ? el('mark', '', part) : part)));
}
// results that stay on screen slide to their new rank, so a change in the query is visible as a change in order
function place(list) {
  const was = new Map([...out.children].map((c) => [c, c.getBoundingClientRect().top]));
  out.replaceChildren(...list);
  if (calm.matches) return;
  const now = list.map((c) => c.getBoundingClientRect().top);
  list.forEach((c, i) => {
    if (!was.has(c)) c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180 });
    else if (Math.abs(was.get(c) - now[i]) > 1) c.animate([{ transform: `translateY(${was.get(c) - now[i]}px)` }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.7,.2,1)' });
  });
}

function answer(text) {
  const { hits, matched } = search(text);
  const best = hits.slice(0, 4);
  best.forEach((h) => {
    mark($('.hit__text', cards[h.i]), docs[h.i].t, matched);
    $('.hit__rank', cards[h.i]).textContent = `Keyword ${h.kw || 'none'}, fuzzy ${h.fz || 'none'}, fused ${h.score.toFixed(4)}`;
  });
  place(best.map((h) => cards[h.i]));
  head.textContent = best.length ? 'Best evidence' : 'Nothing in my work matches that';
  stats.textContent = best.length ? `${hits.length} of ${docs.length} statements matched` : 'Try a skill, a project or a problem you need solved.';
  const ids = new Set(best.map((h) => docs[h.i].p));
  // no tool named in the question: show what the best match is built with
  const lead = best.length ? docs[best[0].i].p : '';
  const named = skills.filter((s) => patterns[s.textContent]?.test(text));
  light({ nodes: ids, skills: new Set(named.length ? named : skills.filter((s) => uses(s).includes(lead))), only: named.length ? null : lead });
}

function job(text) {
  const { found, missing } = matchJob(text, patterns, absent);
  const shown = skills.filter((s) => found.includes(s.textContent) && uses(s).length);
  const listed = found.filter((f) => !shown.some((s) => s.textContent === f));
  const total = found.length + missing.length;
  const group = (title, items, cls) => { const li = el('li', `fit ${cls}`); li.append(el('h3', '', `${title} (${items.length})`)); const ul = el('ul'); ul.append(...items); li.append(ul); return li; };
  const rows = [];
  if (shown.length) rows.push(group('Shown in a project', shown.map((s) => {
    const li = el('li'); li.append(el('b', '', s.textContent), ' in ');
    uses(s).forEach((id, i) => { const a = el('a', '', label(id)); a.href = `#${id}`; li.append(i ? ', ' : '', a); });
    return li;
  }), 'fit--yes'));
  if (listed.length) rows.push(group('On my résumé, no project here', listed.map((t) => el('li', '', t)), 'fit--some'));
  if (missing.length) rows.push(group('Not in my work yet', missing.map((t) => el('li', '', t)), 'fit--no'));
  place(rows);
  if (found.length) {
    const body = `Hi Madhavan,\n\nI compared our role with your portfolio. It matched: ${found.join(', ')}.\n\n`;
    role.href = `mailto:madhavan20906@gmail.com?subject=${encodeURIComponent('A role that matches your portfolio')}&body=${encodeURIComponent(body)}`;
    role.hidden = false;
  }
  head.textContent = total ? `${found.length} of ${total} named skills are in my work` : 'No skills I recognise in that text';
  stats.textContent = 'Compared in your browser. The text you paste is not sent anywhere.';
  light({ skills: new Set(shown), nodes: new Set(shown.flatMap(uses)) });
}

function run(text) {
  text = text.trim();
  const long = text.length > 140;
  examples.forEach((b) => b.setAttribute('aria-pressed', b.dataset.example === text));
  share.hidden = !text || long;
  role.hidden = true; // job() shows it when there is something to talk about
  if (!text) { place([]); head.textContent = 'Ask something, or pick any skill or project'; stats.textContent = ''; return light({ skills: new Set(), nodes: new Set() }); }
  (long ? job : answer)(text);
}
export function ask(text) { box.value = text; run(text); fit(); }
function fit() { box.style.height = 'auto'; box.style.height = `${Math.min(box.scrollHeight + 2, 132)}px`; box.style.overflowY = box.scrollHeight > 132 ? 'auto' : 'hidden'; }

let typing;
box.addEventListener('input', () => { fit(); clearTimeout(typing); typing = setTimeout(() => run(box.value), 90); });
box.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); clearTimeout(typing); run(box.value); } });
$('[data-ask-form]').addEventListener('submit', (e) => { e.preventDefault(); run(box.value); });
$('[data-clear]').addEventListener('click', () => { ask(''); box.focus(); });
examples.forEach((b) => b.addEventListener('click', () => ask(b.dataset.example)));
share.addEventListener('click', async () => {
  const url = `${location.origin}${location.pathname}?q=${encodeURIComponent(box.value.trim())}`;
  try { await navigator.clipboard.writeText(url); share.textContent = 'Link copied'; } catch { share.textContent = 'Copy failed'; }
  setTimeout(() => { share.textContent = 'Copy link to this answer'; }, 1600);
});

// every statement on file for some projects, unranked
function file(ids, title) {
  const mine = docs.map((d, i) => i).filter((i) => ids.includes(docs[i].p));
  mine.forEach((i) => { mark($('.hit__text', cards[i]), docs[i].t, new Set()); $('.hit__rank', cards[i]).textContent = ''; });
  place(mine.map((i) => cards[i]));
  head.textContent = title;
  stats.textContent = `${mine.length} ${mine.length === 1 ? 'statement' : 'statements'} on file. Open the project to run it.`;
}

// hover previews a path, click asks about it
const preview = (n, s) => { n.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') paint(s()); }); n.addEventListener('pointerleave', () => paint(state)); };
skills.forEach((s) => { preview(s, () => ofSkill(s)); s.addEventListener('click', () => { ask(s.textContent); if (!search(s.textContent).hits.length) file(uses(s), `${s.textContent}, used in ${uses(s).map(label).join(', ')}`); light(ofSkill(s)); }); });
nodes.forEach((n) => {
  const id = n.dataset.node;
  preview(n, () => ofNode(id));
  n.addEventListener('click', () => {
    ask('');
    file([id], label(id));
    light(ofNode(id));
  });
});

new ResizeObserver(() => { route(); fit(); }).observe(wiring);
document.fonts.ready.then(route);
ask(new URLSearchParams(location.search).get('q')?.slice(0, 140) || examples[0].dataset.example);
