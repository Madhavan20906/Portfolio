// Site check: run `node _scripts/check.mjs [--offline]` from the repo root. Exits 1 on any failure.
import { readFileSync, existsSync } from 'node:fs';
const pages = ['index.html', '404.html'];
const fails = [];
const offline = process.argv.includes('--offline');

if (!existsSync('resume/Madhavan-P-Resume.pdf')) fails.push('resume/Madhavan-P-Resume.pdf is missing');
for (const f of ['og.png', 'favicon.svg', 'favicon-32.png', 'apple-touch-icon.png', 'robots.txt', 'sitemap.xml'])
  if (!existsSync(f)) fails.push(`${f} is missing`);

const external = new Set();
for (const page of pages) {
  const html = readFileSync(page, 'utf8');
  const refs = [...html.matchAll(/\s(?:href|src)="([^"]+)"/g)].map(m => m[1])
    .concat([...html.matchAll(/srcset="([^"]+)"/g)].flatMap(m => m[1].split(',').map(s => s.trim().split(' ')[0])));
  for (const r of refs) {
    if (r.startsWith('http')) external.add(r);
    else if (r.startsWith('/')) { const p = r.split('#')[0].slice(1) || 'index.html'; if (!existsSync(p)) fails.push(`${page}: ${r} not found`); }
    else if (r.startsWith('#')) { if (r.length > 1 && !html.includes(`id="${r.slice(1)}"`)) fails.push(`${page}: anchor ${r} has no target`); }
  }
  for (const img of html.match(/<img\b[^>]*>/g) || [])
    for (const a of ['alt="', 'width="', 'height="']) if (!img.includes(a)) fails.push(`${page}: img missing ${a.slice(0, -2)}: ${img.slice(0, 80)}`);
  if ((html.match(/<h1\b/g) || []).length !== 1) fails.push(`${page}: expected exactly one h1`);
}

if (!offline) {
  // one at a time: GitHub answers bursts of parallel requests with 503
  for (const u of external) {
    try {
      const res = await fetch(u, { redirect: 'follow', headers: { 'user-agent': 'Mozilla/5.0 (link check)' }, signal: AbortSignal.timeout(60000) });
      // LinkedIn (999) and LeetCode (403) block automated clients even for valid profiles: reported, not failed.
      // LeetCode was verified via its GraphQL API on 2026-11-30 instead.
      if (/linkedin\.com|leetcode\.com|devpost\.com/.test(u) && [403, 999].includes(res.status)) console.log(`note ${res.status} ${u} (bot-blocked)`);
      else if (!res.ok) fails.push(`${res.status} ${u}`);
      else console.log(`ok   ${res.status} ${u}`);
    } catch (e) { fails.push(`ERR ${u} (${e.name})`); }
  }
}

if (fails.length) { console.error('FAIL\n' + fails.join('\n')); process.exit(1); }
console.log(`PASS: ${pages.length} pages, ${external.size} external links${offline ? ' (not fetched)' : ''}`);
