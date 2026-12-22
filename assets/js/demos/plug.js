// Replays what the real LSMDB engine recovered when power was cut after every possible
// number of file-system operations. Recorded by _src/plug.rs; nothing is simulated here.
export default async function init(root) {
  const $ = (k) => root.querySelector(`[data-p="${k}"]`), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const D = await (await fetch(new URL('../../data/plug.json', import.meta.url))).json();
  let timer = 0, op = 0, busy = false; const tried = { fsync: new Map(), none: new Map() };
  const mode = () => ($('sync').checked ? 'fsync' : 'none');
  const draw = (k, open, gone = 0) => { let h = ''; for (let i = 1; i <= k; i++) h += `<i class="s">${i}</i>`; if (open) h += `<i>${k + 1}</i>`; for (let i = 1; i <= gone; i++) h += `<i class="x">${k + i}</i>`; $('grid').innerHTML = h; };
  function map() { const rows = D[mode()], T = tried[mode()], bad = [...T.values()].filter(Boolean).length; $('map').innerHTML = rows.map((_, i) => `<b class="${T.has(i) ? (T.get(i) ? 'l' : 'd') : ''}"></b>`).join(''); $('count').textContent = T.size ? `${T.size} of ${rows.length} moments tried. ${bad ? `Data was lost at ${bad}.` : 'No promise broken.'}` : `${rows.length} moments when the power can fail.`; }
  const stop = () => { clearInterval(timer); timer = 0; };
  function start() { op = 0; root.classList.remove('is-out'); $('go').textContent = 'Pull the plug'; $('say').textContent = $('sync').checked ? 'Saving. A block turns solid once it is safely on disk.' : 'Saving. It says "done" without waiting for the disk.'; stop(); timer = setInterval(() => { const R = D[mode()]; if (op >= R.length - 1) return pull(); op++; draw(R[op][0], R[op][0] < 40); }, $('sync').checked ? 75 : 120); }
  function pull() { if (busy) return; busy = true; stop(); const [a, f] = D[mode()][op]; tried[mode()].set(op, a - f); root.classList.add('is-out'); $('grid').innerHTML = ''; $('say').textContent = 'Power cut.'; $('go').disabled = true;
    setTimeout(() => { root.classList.remove('is-out'); $('go').disabled = false; $('go').textContent = 'Start again'; draw(f, false, a - f); map(); busy = false; $('say').textContent = a === 0 ? 'Cut before it had promised anything. It restarted empty and healthy.' : a === f ? `It promised ${a} writes and restarted with ${f}. Nothing lost.` : `It said "done" ${a} times and restarted with ${f}. That is what fsync prevents.`; }, calm ? 200 : 1100); }
  $('go').addEventListener('click', () => (timer ? pull() : start()));
  $('sync').addEventListener('change', () => { stop(); $('go').textContent = 'Start saving'; $('grid').innerHTML = ''; map(); $('say').textContent = $('sync').checked ? 'It waits for the disk before it promises.' : 'It no longer waits for the disk. Faster, and a lie if the power fails.'; });
  $('all').addEventListener('click', () => { stop(); const R = D[mode()], T = tried[mode()]; let i = 0, bad = 0; $('go').textContent = 'Start saving'; $('all').disabled = true; const t = setInterval(() => { const [a, f] = R[i]; T.set(i, a - f); if (a - f) bad++; draw(f, false, a - f); map(); if (++i >= R.length) { clearInterval(t); $('all').disabled = false; $('say').textContent = bad ? `${R.length} power cuts, one at every moment. Data lost in ${bad}.` : `${R.length} power cuts, one at every possible moment. 0 writes lost.`; } }, calm ? 4 : 26); });
  map();
}
