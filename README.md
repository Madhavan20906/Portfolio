# madhavan20906.github.io

My portfolio: plain HTML, CSS and ES modules, served by GitHub Pages from the root of `main`. There is no build step. Every push to `main` goes live.

## Where things are
- `index.html`: all content, including the skills, projects and wires (`data-uses`) of the evidence map
- `assets/css/site.css`: design tokens first, then components
- `assets/js/corpus.js`: the statements the map searches, how each skill is spelled in job descriptions, and common tools that are not on the résumé
- `assets/js/retrieve.js`: BM25, trigram matching and reciprocal rank fusion
- `assets/js/map.js`: the evidence map
- `assets/js/explore.js`: the project workbench and keyboard shortcuts
- `assets/js/demos/`: one file per live panel, each running that project's real rule or demo data

## Colour
One light family. Amber (`--match`) only ever means "this matched". Text pairs stay at 4.5:1 or better.

## Add a project
1. In `index.html`, add an `<article class="bench">`, a `.picker` link and a `data-node` button, and add the id to `data-uses` on each skill it uses.
2. Add its statements to `corpus.js`, quoted from the résumé or README, and update the statement count in `index.html`.
3. Give it a `.codebit`: a short excerpt copied exactly from the public repo, linked to its commit and lines.
4. For a live panel, add `assets/js/demos/<name>.js` and register it in `demos` in `main.js`.

## Check
```
node _scripts/logic.test.mjs   # search, job matching and the rules behind the live panels
node _scripts/check.mjs        # anchors, images, links (--offline skips links)
```
