// 8 agents: build a plan and run it through the routing rule in backend/app/agents/graph.py, or break the planner and watch the fallback.
import { h, say, button, calm } from './kit.js';
const JOB = { retrieval: 'searches documents and the knowledge graph', reasoning: 'compares the evidence and finds risks', code: 'searches code and runs analysis', meeting: 'reads transcripts for action items', workflow: 'sends the email or opens the ticket', report: 'formats the findings', analytics: 'reads logs, tokens and performance' };
const PLANS = [['Summarise the Q3 launch risks', ['retrieval', 'reasoning', 'report']], ['Turn the stand-up into tickets', ['meeting', 'reasoning', 'workflow']], ['Why did token spend jump?', ['analytics', 'code', 'reasoning', 'report']]];
// planner.py: a plan that is not valid JSON becomes retrieval, then reasoning
const FALLBACK = ['retrieval', 'reasoning'];
const next = (plan, step) => (step >= plan.length || !(plan[step] in JOB) ? 'end' : plan[step]); // route_next_agent
export default function (root) {
  let plan = [], timer, broken = false;
  const list = h('ol', { class: 'plan' }), note = say('Pick a request, or select agents to write your own plan.'), planner = h('b', { class: 'agent agent--lead' }, 'Planner');
  const agents = Object.fromEntries(Object.keys(JOB).map((a) => [a, h('button', { type: 'button', class: 'agent', title: JOB[a], onclick: () => { stop(); if (plan.length < 6) plan.push(a); chips(-1); draw(); } }, a[0].toUpperCase() + a.slice(1))]));
  const draw = (at = -1, p = plan) => { list.replaceChildren(...(p.length ? p.map((a, i) => h('li', { class: i < at ? 'is-done' : i === at ? 'is-now' : '' }, a)) : [h('li', { class: 'is-empty' }, 'no steps yet')])); };
  const light = (a) => { planner.classList.toggle('is-now', a === 'planner'); for (const [k, b] of Object.entries(agents)) b.classList.toggle('is-now', k === a); };
  const stop = () => { clearInterval(timer); light(''); go.disabled = false; };
  const picks = PLANS.map(([q, p], i) => h('button', { type: 'button', class: 'chip', 'aria-pressed': 'false', onclick: () => { stop(); plan = [...p]; chips(i); draw(); run(); } }, q));
  const chips = (i) => picks.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
  function run() {
    if (!plan.length) { note.textContent = 'Add at least one agent first.'; return; }
    stop(); go.disabled = true; const used = broken ? FALLBACK : plan; let step = -1; light('planner'); draw(-1, used); note.textContent = broken ? 'The planner returned nonsense instead of a plan. The code falls back to search, then reason, so the user still gets an answer.' : `The planner split the request into ${used.length} ${used.length === 1 ? 'step' : 'steps'}.`;
    timer = setInterval(() => { step++; const a = next(used, step); draw(step, used); if (a === 'end') { stop(); draw(used.length, used); note.textContent = broken ? 'Answered anyway, by the fallback plan.' : `Done. ${used.length} of 7 specialists worked; the rest stayed asleep.`; return; } light(a); note.textContent = `${a[0].toUpperCase() + a.slice(1)} ${JOB[a]}.`; }, calm.matches ? 500 : 1150);
  }
  const go = button('Run the plan', run, true);
  root.append(h('div', { class: 'chips' }, ...picks), h('div', { class: 'agents' }, planner, ...Object.values(agents)), list, h('div', { class: 'lab__row' }, go, button('Clear', () => { stop(); plan = []; chips(-1); draw(); }), h('label', { class: 'switch' }, h('input', { type: 'checkbox', onchange: (e) => { broken = e.target.checked; run(); } }), 'Break the planner')), note, h('p', { class: 'ex__small' }, 'The routing and the fallback follow the repo. The three sample plans are written by hand; in the app an LLM writes them.')); draw();
}
