// 375 ms: a reaction test against the cluster's median time to elect a new leader.
import { h, say, calm } from './kit.js';
const THEM = 375;
export default function (root) {
  let state = 'idle', timer, t0, best = Infinity;
  const crown = h('div', { class: 'react__crown', 'aria-hidden': 'true' }), word = h('b', {}, 'Press to start');
  const pad = h('button', { type: 'button', class: 'react' }, crown, word);
  const bar = (name, cls) => { const i = h('i'), v = h('span'); return { el: h('div', { class: `race ${cls}` }, h('span', {}, name), h('div', {}, i), v), set(ms, max) { i.style.width = `${ms / max * 100}%`; i.style.transitionDuration = calm.matches ? '1ms' : `${ms}ms`; v.textContent = `${Math.round(ms)} ms`; }, clear() { i.style.transitionDuration = '1ms'; i.style.width = 0; v.textContent = ''; } }; };
  const you = bar('You', 'race--you'), raft = bar('RaftKV', ''), note = say('The leader wears the crown. When it falls, press as fast as you can.');
  const set = (s, text) => { state = s; pad.dataset.state = s; word.textContent = text; };
  function press(now) {
    if (state === 'armed') { clearTimeout(timer); set('early', 'Too early. Press to retry'); note.textContent = 'The leader was still alive. RaftKV waits for proof before it votes too.'; return; }
    if (state === 'fell') {
      const ms = Math.max(1, now - t0), max = Math.max(ms, THEM) * 1.02; best = Math.min(best, ms);
      set('done', 'Press to go again'); you.clear(); raft.clear(); void you.el.offsetWidth; you.set(ms, max); raft.set(THEM, max);
      note.textContent = ms < THEM ? `You win by ${Math.round(THEM - ms)} ms, but you only pressed a button. RaftKV noticed the crash, held a vote and got a majority to agree.` : `RaftKV wins by ${Math.round(ms - THEM)} ms. In that time it noticed the crash, held a vote and got a majority to agree.${best < THEM ? ` Your best is ${Math.round(best)} ms.` : ''}`;
      return;
    }
    set('armed', 'Wait for it'); you.clear(); raft.clear(); note.textContent = 'Watch the crown.';
    timer = setTimeout(() => { set('fell', 'Now!'); requestAnimationFrame((t) => { t0 = t; }); t0 = performance.now(); }, 1200 + Math.random() * 2600);
  }
  pad.addEventListener('pointerdown', (e) => { e.preventDefault(); pad.focus({ preventScroll: true }); press(performance.now()); });
  pad.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); press(performance.now()); } });
  pad.addEventListener('click', (e) => { if (e.detail === 0 && e.pointerType === '') press(performance.now()); }); // assistive tech
  root.append(pad, h('div', { class: 'races' }, you.el, raft.el), note);
}
