// 7 of 7: the sabotages in LSMDB's scripts/fsync_mutation_check.py, with the results its README prints.
import { h, say, button, calm } from './kit.js';
const CUTS = [ // name, the line the script deletes, how many of the crash tests fail
  ['Log write', 'r = wal.sync();', 4], ['Folder, after a flush', 'fs.sync_dir(dir)?;', 4], ['Old log, on switch', 'st.wal.as_mut().unwrap().sync()?;', 1],
  ['Folder, new log', 'self.fs.sync_dir(&self.dir)?;', 4], ['Table of contents', 'w.sync()?;', 4], ['Folder, after a merge', 'self.fs.sync_dir(&self.dir)?;', 4], ['Data table', 'self.file.sync()?;', 4]];
export default function (root) {
  const seen = new Set(), code = h('code', {}, 'Every fsync is in place.'), lamps = [0, 1, 2, 3].map(() => h('i')), note = say('Each lever deletes one real line from the engine. Pull one.');
  const levers = CUTS.map(([name], i) => h('button', { type: 'button', class: 'lever', 'aria-pressed': 'false', onclick: () => pull(i) }, h('i'), h('span', {}, name)));
  let at = -1, auto = 0;
  function pull(i, byHand = true) {
    if (byHand) { clearInterval(auto); all.disabled = false; }
    at = at === i && byHand ? -1 : i;
    levers.forEach((l, k) => { l.setAttribute('aria-pressed', k === at); });
    const fails = at < 0 ? 0 : CUTS[at][2];
    lamps.forEach((l, k) => { l.className = k < fails ? 'is-bad' : ''; l.style.transitionDelay = calm.matches ? '0s' : `${k * 70}ms`; });
    if (at < 0) { code.textContent = 'Every fsync is in place.'; code.className = ''; note.textContent = 'All four crash tests pass again.'; return; }
    seen.add(at); levers[at].classList.add('is-seen'); code.textContent = CUTS[at][1]; code.className = 'is-cut';
    note.textContent = `${fails === 1 ? 'One crash test fails' : 'All four crash tests fail'}, so the sabotage is caught. ${seen.size === 7 ? 'That is all seven.' : `${seen.size} of 7 so far.`}`;
  }
  const all = button('Pull them all, one by one', () => { let i = 0; all.disabled = true; pull(0, false); auto = setInterval(() => { if (++i > 6) { clearInterval(auto); all.disabled = false; return; } pull(i, false); }, calm.matches ? 300 : 620); }, true);
  root.append(h('div', { class: 'levers' }, ...levers), h('div', { class: 'bench-line' }, h('pre', {}, code), h('div', { class: 'lamps', role: 'img', 'aria-label': 'Four crash tests. A red lamp is a failing test.' }, ...lamps)), note, h('div', { class: 'lab__row' }, all));
}
