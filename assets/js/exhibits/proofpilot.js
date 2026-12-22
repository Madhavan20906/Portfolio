// 41%: a see-saw driven by ProofPilot's own scoring rule. It tips where the recommendation flips.
import { h, say, range, button, fmt } from './kit.js';
import { options, score, weightsFor } from '../demos/proofpilot.js';
const [, copilot, gemini] = options;
export default function (root) {
  const wrap = h('div', { class: 'saw' }), note = say(); let last;
  wrap.innerHTML = `<svg viewBox="0 0 640 210" role="img" aria-label="A see-saw with GitHub Copilot on the left and Gemini Code Assist on the right"><path d="M320 120 L360 200 H280z"/><g data-beam><rect x="70" y="112" width="500" height="12"/><g data-a><rect x="84" y="58" width="150" height="54"/><text x="159" y="93">Copilot</text></g><g data-b><rect x="406" y="58" width="150" height="54"/><text x="481" y="93">Gemini</text></g></g></svg>`;
  const beam = wrap.querySelector('[data-beam]');
  const r = range('How much privacy matters', { min: 0, max: 80, step: .5, value: 25 }, set);
  function set(p) {
    const w = weightsFor(p), a = score(copilot, w), b = score(gemini, w), left = a > b, d = Math.abs(a - b);
    r.out.textContent = `${p}%`; beam.style.transform = `rotate(${Math.max(-13, Math.min(13, (left ? -1 : 1) * (2.5 + d * .9)))}deg)`;
    wrap.classList.toggle('is-right', !left);
    note.textContent = `${left ? 'GitHub Copilot' : 'Gemini Code Assist'} wins, ${Math.max(a, b).toFixed(1)} to ${Math.min(a, b).toFixed(1)}.${last !== undefined && last !== left ? ' It just flipped. That point is what a decision-maker needs to see.' : ''}`; last = left;
  }
  const again = button('Recalculate 10,000 times', () => { const seen = new Set(), w = weightsFor(+r.input.value); for (let i = 0; i < 10000; i++) seen.add(options.map((o) => score(o, w)).join()); note.textContent = `${fmt(10000)} recalculations just ran in your browser. Different answers: ${seen.size - 1}.`; });
  set(25); root.append(wrap, r.el, h('div', { class: 'lab__row' }, again), note);
}
