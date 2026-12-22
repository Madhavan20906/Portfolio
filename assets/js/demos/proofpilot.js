// ProofPilot sensitivity analysis. Scores, base weights and presets come from
// artifacts/proofpilot/src/lib/demo.ts and webmcp.ts (evaluate_scenario).
// self-contained on purpose: a cached main.js from an older deploy must not break this module
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export const options = [
  { name: 'Cursor', s: { dev: 95, team: 78, privacy: 45, cost: 68 } },
  { name: 'GitHub Copilot', s: { dev: 84, team: 92, privacy: 62, cost: 78 } },
  { name: 'Gemini Code Assist', s: { dev: 70, team: 74, privacy: 78, cost: 86 } },
];
const base = { dev: 35, team: 25, privacy: 25, cost: 15 };
const presets = {
  balanced: { dev: 25, team: 25, privacy: 25, cost: 25 },
  'enterprise-privacy': { privacy: 50, dev: 20, team: 15, cost: 15 },
  'developer-velocity': { dev: 60, team: 20, privacy: 10, cost: 10 },
  'cost-optimized': { cost: 45, dev: 25, team: 15, privacy: 15 },
};
export const score = (o, w) => Object.keys(w).reduce((t, k) => t + o.s[k] * (w[k] / 100), 0);

// privacy at p%, the other criteria keep their base proportions and share the rest
export function weightsFor(p) {
  const rest = 100 - p, others = base.dev + base.team + base.cost;
  return { privacy: p, dev: base.dev / others * rest, team: base.team / others * rest, cost: base.cost / others * rest };
}
// solve where the leader under base weights is overtaken (the "flip point")
function flipPoint() {
  let prev = null;
  for (let p = 0; p <= 8000; p++) {
    const w = weightsFor(p / 100);
    const top = options.map((o) => score(o, w)).reduce((bi, v, i, a) => (v > a[bi] ? i : bi), 0);
    if (prev !== null && top !== prev) return p / 100;
    prev = top;
  }
  return null;
}

export default function init(root) {
  const slider = root.querySelector('[data-pp-w]');
  const wout = root.querySelector('[data-pp-wout]');
  const rankEl = root.querySelector('[data-pp-rank]');
  const out = root.querySelector('[data-pp-out]');
  const flip = flipPoint();

  const rows = options.map((o) => {
    const row = document.createElement('div');
    row.className = 'rank__row';
    row.innerHTML = '<span class="rank__name"></span><span class="rank__bar"><i></i></span><span class="rank__score"></span>';
    row.querySelector('.rank__name').textContent = o.name;
    rankEl.append(row);
    return row;
  });
  const scale = document.createElement('div');
  scale.className = 'scale';
  scale.innerHTML = `<span style="left:${(flip / 80) * 100}%">flip at ${flip.toFixed(1)}%</span>`;
  slider.insertAdjacentElement('afterend', scale);

  let lastLeader = null;
  function render(w, label) {
    const scored = options.map((o, i) => ({ i, v: score(o, w) })).sort((a, b) => b.v - a.v);
    // FLIP: move rows in the DOM to their new rank, then slide each from where it was.
    // DOM order stays correct even if the section hasn't been laid out yet (content-visibility).
    const before = rows.map((r) => r.getBoundingClientRect().top);
    scored.forEach(({ i }) => rankEl.append(rows[i]));
    rows.forEach((r, i) => {
      const dy = before[i] - r.getBoundingClientRect().top;
      if (!dy || reduced()) return;
      r.style.transition = 'none';
      r.style.transform = `translateY(${dy}px)`;
      void r.offsetWidth; // commit the inverted position before animating back to zero
      r.style.transition = ''; r.style.transform = '';
    });
    scored.forEach(({ i, v }, rank) => {
      const row = rows[i];
      row.querySelector('i').style.setProperty('--w', (v / 100).toFixed(4));
      row.querySelector('.rank__score').textContent = v.toFixed(1);
      row.classList.toggle('is-top', rank === 0);
    });
    const leader = options[scored[0].i].name;
    const changed = lastLeader && leader !== lastLeader;
    out.innerHTML = `<div class="readout__head ${changed && !reduced() ? 'lands' : ''}"><span class="verdict v-info">RECOMMENDS</span><span class="readout__big"></span></div><p></p>`;
    out.querySelector('.readout__big').textContent = leader;
    out.querySelector('p').textContent = `${label}. ${leader} leads at ${scored[0].v.toFixed(1)}, ${(scored[0].v - scored[1].v).toFixed(1)} points ahead of ${options[scored[1].i].name}. An agent could propose these weights; only a person can apply them.`;
    lastLeader = leader;
  }

  function fromSlider() {
    const p = Number(slider.value);
    wout.textContent = `${p}%`;
    root.querySelectorAll('[data-p]').forEach((b) => b.setAttribute('aria-pressed', 'false'));
    render(weightsFor(p), `Privacy & control at ${p}%, the other criteria scaled to share the remaining ${100 - p}%`);
  }
  slider.addEventListener('input', fromSlider);
  root.querySelectorAll('[data-p]').forEach((b) => {
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => {
      root.querySelectorAll('[data-p]').forEach((x) => x.setAttribute('aria-pressed', x === b));
      const w = presets[b.dataset.p];
      slider.value = w.privacy; wout.textContent = `${w.privacy}%`;
      render(w, `Preset "${b.textContent}": developer experience ${w.dev}%, team adoption ${w.team}%, privacy ${w.privacy}%, cost ${w.cost}%`);
    });
  });
  fromSlider();

  // propose_weight_change in webmcp.ts: an agent's change is filed, never applied, until a person decides
  const gate = root.querySelector('[data-pp-gate]');
  const ask = gate.querySelector('[data-pp-propose]');
  const PROPOSED = 45; // the tool's own default
  function decideProposal(approved) {
    gate.querySelector('.inbox').remove();
    ask.hidden = false; ask.focus();
    const note = document.createElement('p');
    note.textContent = approved ? 'You approved it, so the weight changed.' : 'You rejected it, so nothing changed.';
    gate.append(note);
    if (!approved) return;
    const from = Number(slider.value), t0 = performance.now(), ms = reduced() ? 0 : 600;
    const tick = (t) => {
      const k = ms ? Math.min(1, Math.max(0, t - t0) / ms) : 1;
      slider.value = Math.round(from + (PROPOSED - from) * k); fromSlider();
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  ask.addEventListener('click', () => {
    gate.querySelector(':scope > p')?.remove();
    ask.hidden = true;
    const box = document.createElement('div');
    box.className = 'inbox lands';
    box.innerHTML = `<p><strong>Waiting for you.</strong> The agent proposes privacy at ${PROPOSED}%. The ranking above has not moved.</p><div class="chips"><button type="button" class="btn btn--sm btn--solid">Approve</button><button type="button" class="btn btn--sm">Reject</button></div>`;
    const [yes, no] = box.querySelectorAll('button');
    yes.addEventListener('click', () => decideProposal(true));
    no.addEventListener('click', () => decideProposal(false));
    gate.append(box); yes.focus();
  });
}
