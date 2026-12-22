// Loads the cluster engine once: RaftKV's raft package compiled to WebAssembly.
// Source: _src/cluster in this repo.
let ready;
export const COLORS = ['#FF93CF', '#6CC9FF', '#FFA35C', '#B7A2FF', '#5FE3A1', '#FF7A66', '#4FDCD6', '#93B0FF', '#EE8DF2'];
export function loadRaft() {
  return (ready ??= (async () => {
    await new Promise((ok, no) => { const s = document.createElement('script'); s.src = new URL('wasm_exec.js', import.meta.url); s.onload = ok; s.onerror = no; document.head.append(s); });
    const go = new globalThis.Go();
    const res = await fetch(new URL('../cluster.wasm', import.meta.url));
    if (!res.ok) throw new Error('cluster.wasm ' + res.status);
    const { instance } = await WebAssembly.instantiate(await res.arrayBuffer(), go.importObject);
    go.run(instance);
    return globalThis.raft;
  })().catch((e) => { ready = undefined; throw e; }));
}
/** Runs a cluster in real time while `el` is on screen and the tab is visible. */
export function drive(raft, id, el, paint) {
  let last = 0, acc = 0, on = false, raf = 0;
  const frame = (t) => {
    if (!on) return;
    acc = Math.min(acc + t - last, 80); last = t;
    const n = Math.floor(acc / 10);
    if (n) { acc -= n * 10; paint(JSON.parse(raft.run(id(), n)), t); }
    raf = requestAnimationFrame(frame);
  };
  const set = (v) => { if (v === on) return; on = v; cancelAnimationFrame(raf); if (on) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  let seen = false;
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; set(seen && !document.hidden); }).observe(el);
  document.addEventListener('visibilitychange', () => set(seen && !document.hidden));
}
