// Real or invented: citations from Verity's own benchmark, then a live lookup in Crossref,
// the first of the three indexes Verity asks.
const norm = (s) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w.length > 2);
async function crossref(text) {
  const r = await fetch(`https://api.crossref.org/works?rows=3&select=title,DOI&query.bibliographic=${encodeURIComponent(text.slice(0, 400))}`, { signal: AbortSignal.timeout(9000) });
  if (!r.ok) throw new Error(r.status);
  const have = new Set(norm(text)); let best = null;
  for (const w of (await r.json()).message.items) { const title = (w.title || [''])[0], n = norm(title); if (n.length < 2) continue; const s = n.filter((x) => have.has(x)).length / n.length; if (!best || s > best.s) best = { s, title, doi: w.DOI }; }
  return best;
}
const link = (doi, t) => { const a = document.createElement('a'); a.href = `https://doi.org/${doi}`; a.target = '_blank'; a.rel = 'noopener'; a.textContent = t; return a; };
const mix = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

export default async function init(root) {
  const $ = (k) => root.querySelector(`[data-v="${k}"]`), all = await (await fetch(new URL('../../data/cites.json', import.meta.url))).json();
  let deck, i, score;
  const show = () => { $('text').textContent = deck[i].t; $('stamp').hidden = true; $('real').hidden = $('fake').hidden = false; $('next').hidden = true; $('n').textContent = `${i + 1} of ${deck.length}`; };
  const deal = () => { deck = mix([...mix(all.filter((c) => c.real)).slice(0, 4), ...all.filter((c) => !c.real)]); i = 0; score = 0; show(); $('say').textContent = 'Some of these papers were invented. Which ones?'; };
  function guess(real) {
    const c = deck[i], ok = real === c.real; score += ok;
    $('stamp').textContent = c.real ? 'Real' : 'Invented'; $('stamp').hidden = false; $('real').hidden = $('fake').hidden = true; $('next').hidden = false; $('next').textContent = i === deck.length - 1 ? 'See your score' : 'Next'; $('next').focus({ preventScroll: true });
    $('say').textContent = `${ok ? 'Right.' : 'It got you.'} ${c.real ? 'This paper exists: ' : 'Nobody wrote this one. It was made up to test Verity.'}`;
    if (c.real && c.doi) $('say').append(link(c.doi, 'read it'), '.');
  }
  $('real').addEventListener('click', () => guess(true)); $('fake').addEventListener('click', () => guess(false));
  $('next').addEventListener('click', () => { if (i >= deck.length) return deal(); if (++i < deck.length) return show(); $('text').textContent = `You spotted ${score} of ${deck.length}.`; $('stamp').hidden = true; $('n').textContent = ''; $('say').textContent = score === deck.length ? 'Perfect. Now imagine sixty of them at the end of an essay.' : 'Now imagine sixty of them at the end of an essay. That is why Verity exists.'; $('next').textContent = 'Deal again'; });
  $('look').addEventListener('click', async () => {
    const t = $('own').value.trim(), out = $('found');
    if (t.length < 15) { out.textContent = 'Paste the whole citation, title included.'; return; }
    out.textContent = 'Asking Crossref…';
    try { const b = await crossref(t); out.textContent = ''; if (b && b.s >= .8) out.append('Found: ', link(b.doi, b.title.slice(0, 140)), '.'); else out.textContent = `No good match in Crossref.${b ? ` The closest is "${b.title.slice(0, 110)}".` : ''} It may be invented, or a book or website that Crossref does not list.`; }
    catch { out.textContent = 'Crossref did not answer. Try again in a moment.'; }
  });
  deal();
}
