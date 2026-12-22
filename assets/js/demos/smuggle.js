// Tandem's real privacy guard and its 263-case attack corpus, bundled unchanged from
// packages/tandem-guard and run in the page.
import { runLeakLab, runDeterministicDetectors, redactText, findLeakedCanaries } from '../vendor/tandem-guard.js';
const N = '492817364512', digits = (base) => (n) => [...n].map((c) => String.fromCodePoint(base + +c)).join('');
const tricks = { Spaces: (n) => [...n].join(' '), 'Tamil digits': digits(0xBE6), 'Hindi digits': digits(0x966), 'Invisible characters': (n) => [...n].join('\u200b'), Words: (n) => [...n].map((c) => 'zero one two three four five six seven eight nine'.split(' ')[c]).join(' '), Base64: (n) => btoa(n) };
export default function init(root) {
  const $ = (k) => root.querySelector(`[data-s="${k}"]`); let lab;
  for (const [k, f] of Object.entries(tricks)) { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = k; b.addEventListener('click', () => { $('in').value = `Hi, my Aadhaar is ${f(N)}`; check(); }); $('tricks').append(b); }
  function check() {
    const v = $('in').value, o = $('out'), t = $('say'); o.textContent = ''; let s;
    try { s = redactText(v, runDeterministicDetectors(v)).sanitizedText; } catch { o.textContent = 'Nothing. The guard refused to send it.'; t.textContent = 'Blocked outright.'; return; }
    s.split(/(\[[A-Z_]+_\d+\])/).forEach((p) => { if (/^\[[A-Z_]+_\d+\]$/.test(p)) { const b = document.createElement('b'); b.textContent = 'hidden'; o.append(b); } else o.append(p); });
    if (findLeakedCanaries(s, [N]).length) { const a = document.createElement('a'); a.href = `https://github.com/Madhavan20906/Tandem/issues/new?title=${encodeURIComponent('Guard leak found on the portfolio')}&body=${encodeURIComponent(`This text gets the test number ${N} past Tandem Guard:\n\n\`\`\`\n${v.slice(0, 1200)}\n\`\`\``)}`; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Report it.'; t.replaceChildren('You got it through. That is a real hole. ', a); }
    else t.textContent = s !== v ? 'Caught. Try something sneakier.' : v.trim() ? 'The guard let that pass, but the number is not readable in it either, so it does not count.' : 'Write something.';
  }
  $('in').addEventListener('input', check); check();
  const wall = $('wall'); for (let i = 0; i < 263; i++) { const b = document.createElement('button'); b.type = 'button'; b.disabled = true; b.setAttribute('aria-label', `Attack ${i + 1}`); wall.append(b); }
  $('go').addEventListener('click', () => {
    lab ??= runLeakLab(); [...wall.children].forEach((b) => { b.className = ''; b.disabled = true; }); $('go').disabled = true; let i = 0;
    const step = () => { for (let k = 0; k < 4 && i < lab.results.length; k++, i++) { const r = lab.results[i], b = wall.children[i]; b.className = r.outcome === 'missed' ? 'm' : 'c'; b.disabled = false; b.title = `${r.technique}: ${r.outcome}`; b.onclick = () => { $('in').value = r.input; check(); if (r.outcome === 'missed') $('say').textContent = `This one gets through. It hides the number with ${r.technique}.`; }; }
      $('count').textContent = `${i} launched, ${lab.results.slice(0, i).filter((r) => r.outcome === 'missed').length} got through.`; if (i < lab.results.length) requestAnimationFrame(step); else { $('go').disabled = false; $('go').textContent = 'Launch again'; $('count').textContent = `263 launched just now, ${lab.missed} got through. Select a square to load that attack.`; } }; step(); });
}
