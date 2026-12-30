# 🩸 bloodbank

**Live at [bloodbank.sh](https://bloodbank.sh)** — the unofficial package index for the
[Blood programming language](https://blood-lang.org).

Blood has no central registry: dependencies are declared as `github:owner/repo@tag`.
bloodbank fills the discovery gap by indexing every `package.blood` manifest on GitHub
and putting Blood's **capability system** front and center — each package page shows
exactly what a package is allowed to touch (`caps: [.Fs, .Net, .Process, …]`) before
you depend on it, enforced by the compiler, not by trust.

## What it does

- **Index & search** — full-text search over every package on GitHub, with
  one-command install snippets, dependencies, dependents, and manifests.
- **API docs** ([bloodbank.sh/docs](https://bloodbank.sh/docs)) — auto-generated from
  each package's sources: every `pub` declaration with its `///` doc comments and full
  signatures, *including* `needs { … } fails { … }` effect clauses.
- **Capability surfacing** — pure packages (no caps) get called out; FFI is flagged;
  toolchain mirrors are detected and excluded from the index.
- **README badges** — `https://bloodbank.sh/badge/{owner}/{repo}[/{dir}].svg`
- **Open data** — the whole index as [JSON](https://bloodbank.sh/packages.json)
  (CORS-enabled), an [RSS feed](https://bloodbank.sh/feed.xml) of fresh packages,
  and [llms.txt](https://bloodbank.sh/llms.txt) for AI assistants.
- **Dynamic OG cards** — per-package share images rendered server-side (SVG → resvg).
- **Playground** — runs real `blood run` server-side, sandboxed by Blood's own
  capability checks plus process isolation (currently behind a feature flag).

## How it works

```
GitHub code search ──► crawler ──► SQLite (FTS5) ──► HTTP server
     (everything after the arrows is written in Blood)
     filename:package.blood         │
     + git trees + raw sources      ├── manifest parser (package.blood is a Blood struct literal)
                                    ├── API extractor (pub decls + /// docs, needs/fails kept)
                                    ├── lines-of-Blood counter (cached by pushed_at)
                                    └── mirror detection (bundled-name overlap ≥ 10 ⇒ excluded)
```

- **Stack**: Blood, all the way down (`crawler/`): the crawler, the SQLite layer
  (pkg/bsqlite — window functions and contentless FTS5 included), the HTTP server
  (pkg/http), the HTML templating (pkg/html's injection-safe interpolators), and the
  OG card renderer (text.font glyph outlines → pkg/svg rasterizer → pkg/image PNG).
  One 6 MB static binary serves the whole site. A site about Blood packages should
  eat its own dog food; the earlier SvelteKit implementation it replaced is still in
  `src/` for comparison (`Dockerfile.node` builds it).
- **Crawler** (`crawler/`): finds every `package.blood` via GitHub code search
  (`gh api`, same transport as anomalyco/blood-watch), parses manifests tolerantly
  (they're Blood struct literals, not JSON), then scans each repo's `.blood` sources
  once per push — shallow clones reused between crawls — for line counts and public
  API items. `bloodbank crawl data/bloodbank.db` refreshes everything, mirrors and
  FTS included.
- **No build-time data**: the site reads SQLite at request time; the crawler writes it.

## Running locally

```sh
npm install
npm run crawl   # needs the GitHub CLI (`gh auth login`) or GITHUB_TOKEN
npm run dev
```

| Env var | Purpose |
| --- | --- |
| `BLOODBANK_DATA` | Directory for `bloodbank.db` (default `./data`) |
| `GITHUB_TOKEN` + `CRAWL_INTERVAL_HOURS` | Enable the scheduled recrawl |
| `PLAYGROUND_ENABLED=1` | Enable `/playground` and `/api/run` (needs the Blood toolchain + clang 16+) |
| `BLOOD_BIN`, `BLOOD_CC` | Paths for the playground's compiler invocation |

## Status

Unofficial, and Blood is early pre-alpha — expect everything (here and upstream) to
change. Not affiliated with [Anomaly](https://anomaly.co).

MIT © Wes
