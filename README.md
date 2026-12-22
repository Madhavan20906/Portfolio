# madhavan20906.github.io

My portfolio: plain HTML, CSS and ES modules, served by GitHub Pages from the root of `main`. There is no build step. Every push to `main` goes live.

## Where things are
- `index.html`: all content
- `assets/css/site.css`: design tokens first, then components
- `assets/js/main.js`: navigation, search, skills, loading of live panels
- `assets/js/explore.js`: project strips, engineer view, project rail, keyboard shortcuts
- `assets/js/demos/`: one file per live panel, each running that project's real rule or demo data

## Colour
Each project owns one light colour family, set by `data-c="project-id"`: `--tint` (ground), `--tint-2` (bars, selected states), `--line` (borders) and `--stamp` (titles and links). No fills darker than `--stamp`. Text pairs must stay at 4.5:1 or better.

## Add a project
1. Add its four colours in `site.css` next to the other `[data-c]` rules.
2. In `index.html`, copy an `<article class="bench">`, a `.strip`, a `.rail` link and a `.spread` item, and change the id and `data-c`.
3. Add its name to `names` and `targets` in `main.js`, and its id to the skills that use it.
4. For a live panel, add `assets/js/demos/<name>.js` and register it in `demos` in `main.js`.

## Check
```
node _scripts/logic.test.mjs   # the rules behind the live panels
node _scripts/check.mjs        # anchors, images, links (--offline skips links)
```
