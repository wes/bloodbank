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
- **The pulse** ([bloodbank.sh/pulse](https://bloodbank.sh/pulse)) — ecosystem analytics
  over time: packages, repos, stars and lines of blood, snapshotted every crawl into
  `stats_snaps`, charted server-side, exported as [JSON](https://bloodbank.sh/pulse.json),
  and baked into a live share card (`/og/pulse/<date>.png`) for posting anywhere.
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
  eat its own dog food — there is no JavaScript, no Node, no framework left in the
  repo.
- **Crawler** (`crawler/`): finds every `package.blood` via GitHub code search
  (`gh api`, same transport as anomalyco/blood-watch), parses manifests tolerantly
  (they're Blood struct literals, not JSON), then scans each repo's `.blood` sources
  once per push — shallow clones reused between crawls — for line counts and public
  API items. `bloodbank crawl data/bloodbank.db` refreshes everything, mirrors and
  FTS included.
- **No build-time data**: the site reads SQLite at request time; the crawler writes it.
- **Self-refreshing**: in production the same binary also runs `bloodbank cron`,
  which recrawls on an interval (due-checked against the newest star snapshot, so
  restarts never cause crawl storms) while the server keeps reading the same
  WAL-mode database. Enabled by setting `GITHUB_TOKEN` (and optionally
  `CRAWL_INTERVAL_HOURS`, default 6) on the container.

## Running locally

```sh
cd crawler
blood build --release -o bloodbank          # needs the Blood toolchain (v0.0.28+)
./bloodbank crawl ../data/bloodbank.db      # needs the GitHub CLI (`gh auth login`)
./bloodbank serve ../data/bloodbank.db 4180 static
```

`bloodbank cron <db> [hours]` runs the crawl on a loop (default every 6 h);
production runs it next to `serve` via `entrypoint.sh`.

`serve` takes the database path, a port, and the static-assets directory — no
environment variables, no config files.

## Status

Unofficial, and Blood is early pre-alpha — expect everything (here and upstream) to
change. Not affiliated with [Anomaly](https://anomaly.co).

MIT © Wes
