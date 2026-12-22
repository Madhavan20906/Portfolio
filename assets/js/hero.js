// The name is a nine-node Raft cluster. Click a letter to crash that node; the leader
// wears the crown and its colour fills the screen.
import { loadRaft, drive, COLORS } from './raft-loader.js';

const hero = document.querySelector('[data-hero]');
const letters = [...hero.querySelectorAll('[data-letter]')];
const crown = hero.querySelector('[data-crown]'), wire = hero.querySelector('[data-wire]'), say = hero.querySelector('[data-say]'), stat = hero.querySelector('[data-stat]'), blackout = hero.querySelector('[data-blackout]');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const DOWN = 5000;
const mid = letters.map((l) => +l.dataset.mid);
const name = (i) => ({ 1: 'the first A', 4: 'the second A', 6: 'the third A' }[i] ?? letters[i].dataset.letter);
const Name = (i) => name(i).replace(/^t/, 'T');
const dots = Array.from({ length: 70 }, () => { const r = document.createElementNS('http://www.w3.org/2000/svg', 'rect'); r.setAttribute('visibility', 'hidden'); wire.append(r); return r; });

let raft, id = 0, view = null, seat = -2, wasDark = false, logN = 0, victim = -1, hold = 0;
function speak(text, ms = 1600) { if (say.textContent !== text) say.textContent = text; hold = performance.now() + ms; }

function kill(i) {
  if (!raft || !view || !view.nodes[i][0]) return;
  const led = view.leader === i;
  if (!raft.kill(id, i)) return;
  victim = i;
  const up = view.nodes.filter((n) => n[0]).length - 1;
  speak(up < 5 ? 'Fewer than five left. No majority, so it refuses to write anything.' : led ? `You crashed the leader. The others are voting.` : `${Name(i)} is down. It was not leading, so nothing stops.`, 2200);
}
letters.forEach((l, i) => {
  l.addEventListener('click', () => kill(i));
  l.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); kill(i); } });
});
blackout.addEventListener('click', () => { if (!view) return; const up = view.nodes.map((n, i) => (n[0] ? i : -1)).filter((i) => i >= 0); up.sort((a, b) => (b === view.leader) - (a === view.leader)).slice(0, Math.max(1, up.length - 4)).forEach((i) => raft.kill(id, i)); speak('Five nodes gone. No majority, so it refuses to write anything.', 2600); });

function paint(v, now) {
  view = v;
  const dark = v.dark;
  if (dark !== wasDark) { hero.classList.toggle('is-dark', dark); wasDark = dark; if (!dark && v.leader >= 0) speak(`${Name(v.leader)} leads now. Nothing was lost.`, 2600); }
  if (!dark && v.leader >= 0 && v.leader !== seat) {
    seat = v.leader;
    hero.style.setProperty('--c', COLORS[seat]);
    crown.style.transform = `translateX(${mid[seat]}px)`;
  }
  crown.classList.toggle('is-loose', v.leader < 0 || dark);
  v.nodes.forEach((n, i) => {
    const l = letters[i];
    l.classList.toggle('is-down', !n[0]);
    if (!n[0]) l.style.setProperty('--back', (1 - n[3] / DOWN).toFixed(3));
  });
  if (!calm.matches) {
    let k = 0;
    for (const [f, t, p, kind] of v.net) {
      if (k >= dots.length) break;
      const r = dots[k++], s = kind === 2 ? 13 : kind === 1 ? 9 : 5;
      r.setAttribute('width', s); r.setAttribute('height', s);
      r.setAttribute('transform', `translate(${mid[f] + (mid[t] - mid[f]) * p / 100 - s / 2} ${-s / 2})`);
      r.setAttribute('visibility', 'visible');
    }
    for (; k < dots.length; k++) dots[k].setAttribute('visibility', 'hidden');
  }
  stat.textContent = `${v.saved.toLocaleString('en')} writes saved, ${v.lost} lost`;
  if (v.logN !== logN) { logN = v.logN; const [what, who] = v.log.split(' '); if (what === 'up' && now > hold - 900) speak(`${Name(+who)} is back and catching up from its own disk.`, 1500); }
  if (now > hold + 1400 && !dark) speak(`This name is a running database, led by ${name(v.leader < 0 ? seat : v.leader)}. Click a letter to crash it.`, 0);
}

export async function startHero() {
  try {
    raft = await loadRaft();
    id = raft.boot(9, 7 + Math.floor(Math.random() * 1e6), false, DOWN);
    hero.classList.add('is-live');
    letters.forEach((l, i) => { l.setAttribute('role', 'button'); l.setAttribute('tabindex', '0'); l.setAttribute('aria-label', `Crash node ${i + 1}, ${l.dataset.letter}`); });
    drive(raft, () => id, hero, paint);
  } catch (e) { console.error(e); say.textContent = ''; stat.textContent = ''; blackout.hidden = true; }
}
