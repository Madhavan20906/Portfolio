# madhavan20906.github.io

My portfolio: plain HTML, CSS and ES modules, served by GitHub Pages from the root of `main`. There is no build step. Every push to `main` goes live.

Every path is relative, so the site works at the root of a domain or in a folder such as `/Portfolio/`. The absolute address appears only in the `<head>` of `index.html`, `404.html`, `sitemap.xml` and `robots.txt`.

## Where things are
- `index.html`: all content, including the skills, projects and wires (`data-uses`) of the job matcher
- `assets/js/hero.js`: the name in the hero, a nine-node cluster you can crash
- `assets/cluster.wasm`, `assets/js/raft-loader.js`: RaftKV's `raft` package compiled to WebAssembly, and the code that runs it
- `assets/css/site.css`: design tokens first, then components
- `assets/js/corpus.js`: the statements the map searches, how each skill is spelled in job descriptions, and common tools that are not in my work
- `assets/js/retrieve.js`: BM25, trigram matching and reciprocal rank fusion
- `assets/js/map.js`: the job matcher and its wires
- `assets/js/dots.js`: one dot per solved problem
- `assets/js/explore.js`: the project index, one open at a time, and keyboard shortcuts
- `assets/js/exhibits/`: one file per project, turning its headline result into something you can play with; `kit.js` has the shared pieces
- `assets/js/about.js`: the profile summary at three lengths (`data-level` on each sentence in `index.html`)
- `assets/js/breaker.js`: the "Break this whole page" mode
- `assets/data/deadline.json`: Tandem's 93 held-out tasks, with the deadline each unlocks at, computed by the repo's own `compilePolicy()`
- `assets/js/demos/`: one file per live panel, each running that project's real code, rule or recorded data
- `_src/`: source of the cluster engine (Go) and the LSMDB power-cut recorder (Rust). GitHub Pages does not publish folders that start with `_`

## Colour
White page, black ink. Colour belongs to whatever is alive: the hero takes the leader's colour, a project floods with its own when you hover or open it, and violet (`--match`) means "this matched". Text pairs stay at 4.5:1 or better.

## Rebuild the cluster engine
```
cd _src/cluster
go test ./...
GOOS=js GOARCH=wasm go build -trimpath -ldflags="-s -w" -o ../../assets/cluster.wasm .
```

## Add a project
1. In `index.html`, add an `<article class="bench">` with its `.row` and its colour in `--c`, and a `data-node` button, and add the id to `data-uses` on each skill it uses.
2. Add its statements to `corpus.js`, quoted from the résumé or README, and update the statement count in `index.html`.
3. Give it a `.codebit`: a short excerpt copied exactly from the public repo, linked to its commit and lines.
4. Set `data-roles` for the role filter and link the repo in `.row__git`. Add `assets/js/exhibits/<id>.js` for the headline result; it must run the project's rule or its published data.
5. For a live panel, add `assets/js/demos/<name>.js` and register it in `demos` in `main.js`.

## Check
```
node _scripts/logic.test.mjs   # search, job matching and the rules behind the live panels
node _scripts/check.mjs        # anchors, images, links (--offline skips links)
```
