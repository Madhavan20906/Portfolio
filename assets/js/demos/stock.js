// StockBot signal fusion, ported from src/signals/generator.py with the weights in configs/default.yaml.
const W = { lstm: 0.4, rl: 0.4, sent: 0.2 }, BUY = 0.6, SELL = 0.4;
const unit = (score) => (score + 1) / 2; // [-1, 1] to [0, 1]

export function fuse(lstm, rl, sent) {
  const parts = [W.lstm * unit(lstm), W.rl * unit(rl), W.sent * unit(sent)];
  const composite = parts[0] + parts[1] + parts[2];
  if (composite >= BUY) return { composite, parts, signal: 'BUY', confidence: (composite - BUY) / (1 - BUY) };
  if (composite <= SELL) return { composite, parts, signal: 'SELL', confidence: (SELL - composite) / SELL };
  return { composite, parts, signal: 'HOLD', confidence: 1 - Math.abs(composite - 0.5) * 2 };
}

const tone = { BUY: 'v-approve', SELL: 'v-deny', HOLD: 'v-escalate' };
const presets = { agree: [80, 70, 60], panic: [10, 0, -100], split: [90, -90, 0], sell: [-66, -90, -80] };

export default function init(root) {
  const $ = (s) => root.querySelector(s);
  const inputs = [...root.querySelectorAll('[data-s]')];
  const buttons = [...root.querySelectorAll('[data-s-preset]')];
  let last;
  function render() {
    const v = inputs.map((i) => i.value / 100);
    inputs.forEach((i, n) => { root.querySelector(`[data-s-out="${i.dataset.s}"]`).textContent = (v[n] > 0 ? '+' : '') + v[n].toFixed(2); });
    const r = fuse(...v);
    $('[data-s-needle]').style.left = `${r.composite * 100}%`;
    r.parts.forEach((p, n) => { $(`[data-s-part="${n}"]`).style.width = `${p * 100}%`; });
    const tag = $('[data-s-signal]');
    tag.textContent = r.signal;
    tag.className = `verdict ${tone[r.signal]}`;
    if (last && last !== r.signal) { void tag.offsetWidth; tag.classList.add('lands'); }
    last = r.signal;
    $('[data-s-text]').textContent = `Composite ${r.composite.toFixed(3)}, confidence ${Math.round(r.confidence * 100)}%. Buy starts at 0.60 and Sell at 0.40.`;
  }
  inputs.forEach((i) => i.addEventListener('input', () => { buttons.forEach((b) => b.setAttribute('aria-pressed', 'false')); render(); }));
  buttons.forEach((b) => b.addEventListener('click', () => {
    inputs.forEach((i, n) => { i.value = presets[b.dataset.sPreset][n]; });
    buttons.forEach((x) => x.setAttribute('aria-pressed', x === b));
    render();
  }));
  render();
}
