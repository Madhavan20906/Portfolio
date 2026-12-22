# Progress

Working copy: `D:\madhavan-work\portfolio` (C: is full), branch `redesign`.
User instruction 2026-11-30: run every phase without stopping, then push and update the live site; ask doubts at the end.

- [x] Phase 1 audit (AUDIT.md, shots/before-*)
- [x] Phase 2 discovery: Q1 yes (resume right on AGG), Q2 yes ($250), Q3 resume right (CodeChef 2,500+), Q4 b (AI Engineer), LeetCode 1914; other questions defaulted, listed under "Open questions"
- [x] Phase 3 direction: "Receipts" (DIRECTION.md)
- [x] Phase 4 plan (PLAN.md)
- [x] Phase 5 build
- [x] Phase 6 verify (below)
- [x] Phase 7 critique + refine (2 passes, independent review agent)
- [x] Phase 8 deliver: merged to main and pushed (user asked to push and update the site)

## Phase 6 evidence (2026-11-30, local `python -m http.server`)
| Check | Tool | Result |
|---|---|---|
| Site check (resume present, local refs, anchors, img alt/size, one h1) | `node _scripts/check.mjs` | PASS |
| External links (31) | same script, fetch | 29 × 200; LinkedIn 999 and LeetCode 403 are bot blocks; LeetCode verified via GraphQL API |
| Overflow at 360/390/768/1024/1440/1920 | Playwright `scrollWidth == clientWidth` | pass (after stamp fix) |
| Text < 12 px | Playwright computed styles | 0 |
| Keyboard | Playwright Tab ×63 | every stop has a ≥2 px outline, scrolls into view, order follows reading order |
| Reduced motion | Playwright `emulateMedia` | 0 waiting elements, all receipt lines opacity 1, scroll-behavior auto |
| axe-core 4.10.2 (wcag2a/aa, 21, 22aa, best-practice) | Playwright | 0 violations at 1440 and 390 after landmark fix; 1 "incomplete" contrast on rotated stamp = false positive (stamp/concrete 7.71:1) |
| Console | Playwright listeners, load + scroll + hover + click | 0 errors, 0 warnings |
| Lighthouse 12 mobile | `npx lighthouse` | Perf 99, A11y 100, BP 100, SEO 100; LCP 2.0 s, CLS 0, TBT 90 ms |
| Lighthouse 12 desktop | same, `--preset=desktop` | 100/100/100/100; LCP 0.5 s, CLS 0.004 |
| JS shipped | file size | ~1 KB unminified, 0 dependencies |
| Contrast (tokens) | computed | ink/concrete 14.23, ink-2/concrete 6.98, stamp/concrete 7.71, stamp/tint 6.98 |
INP: not measurable in lab; TBT 90 ms used as proxy.

## Notes
Playwright MCP writes only under C:\Users\madha → copied to .redesign/shots. No gh CLI. Full-page capture over 16k px fails in Chrome → clipped chunks.

## Phase 7: design-director scores (independent general-purpose review agent, screenshots + source)
| Dimension | Before | After refine |
|---|---|---|
| Distinctiveness | 8 | 9 |
| First-screen impact | 7 | 8 |
| Typography | 8 | 8 |
| Layout intent, every viewport | 6 | 8 |
| Project impact | 6 | 7 |
| Cohesion | 7 | 8 |
| Motion | 8 | 8 |
| Generic/weak (higher = less) | n/a | 7 |
| Stronger engineer? | 8 | 8 |
Applied: mobile hero order (receipt in first screen), hero prints on load, Tandem receipt (no duplicated numbers), pull-quote endings (Tandem, AIMLP, AquaSentinel), GG receipt after media, AIMLP receipt leads with bug caught, Recognition receipt, SentinelMesh mobile crop, side-by-side mobile buttons, footer links to site source.
Declined: recolouring Grant Guardian screenshots (misrepresents real UI); cutting index/certifications (brief wants an index; user's resume facts); new AIMLP outcome numbers (none in sources). Remaining sub-8 items (project impact 7, generic 7) trace to these declines; reviewer accepted all three.
Re-verified after refine: axe 0 violations (1440, 390), overflow 0 at all 6 widths, 63 tab stops all outlined, reduced motion OK, console clean, check.mjs PASS (32 links), Lighthouse mobile 99/100/100/100 twice (LCP 2.0–2.1 s, CLS 0), desktop 100/100/100/100.
Shipped weight (gzip): index.html 9.2 KB, site.css 4.8 KB, site.js 0.7 KB, fonts 113 KB.

## v2 "Proving Ground" (2026-11-30, branch `interactive`)
User: current site "isn't that enriched"; rebuild from the resume only, far more interactive than geekedmadhav.vercel.app, no copying. User will finish any resume claims that aren't yet done within a month (site not shown to recruiters before then).
Concept: every project ships an instrument that runs the project's real rule or published demo data:
- Hero: SentinelMesh access policy ported line for line from governance.ts (grant table, injection regex, social-engineering regex, Policy Twin), plus a 1,000-attempt storm.
- Grant Guardian: 7-step investigation replay from lib/db/src/seed.ts (STAP retraction real; second-order paper is demo data, labelled).
- ProofPilot: sensitivity analysis with the repo's options, scores, weights and presets; flip at 40.6% (matches resume "41%").
- Enterprise Copilot: RRF with k = 60 from qdrant.py (toy corpus, labelled).
- AIMLP: drift lab with the repo's KS thresholds, severity cut-offs, health weights and the High-drift cap (the 45% bug, toggleable).
- Voice assistant: online/offline routing illustration (labelled).
Removed (not on resume): Tandem and other non-resume projects; AquaSentinel kept only as the award.
Verified: logic self-test (_scripts/logic.test.mjs), check.mjs PASS (18 links, sequential), axe 0 violations at 390/1440, overflow 0 at 360–1920, console clean through a full interaction sweep, keyboard complete to footer with visible focus, reduced motion (no pending steps, instant scroll), Lighthouse desktop 100/100/100/100, mobile perf 74–99 across runs (host noise; LCP 2.1–2.3 s, CLS ≤ 0.041), A11y/BP/SEO 100. JS 5.2 KB gzip initial, 13.2 KB total.
Fixes found in testing: KS p-value near D=0, ProofPilot row overlap (now FLIP with DOM reorder), instruments skipped by fast scroll (scroll-position start), mobile long tasks (content-visibility), font-swap CLS (Archivo font-display: block), demos decoupled from main.js exports (stale-cache mismatch).
Post-deploy fix (same day): content-visibility made anchor jumps land up to 1,510 px off (estimated section heights), so it was removed. Instruments that render above an anchor now re-align it until the visitor scrolls. Removed a double scroll offset on project sections. Verified: jumps land at 72 px (under the sticky bar) at 390/1440, with and without reduced motion; axe 0; overflow 0 at 360–1920; console clean; Lighthouse mobile 98/99/99 on a quiet machine (earlier 49–97 runs were host load), A11y/BP/SEO 100.

## Superseded, 22 December 2026
The sea-glass "Proving Ground" design described in this folder was replaced. The name is now a live cluster, projects are an index that opens in place, and colour marks whatever is alive. The fact rules in `CONTENT.md` still apply. The README describes the current design.
