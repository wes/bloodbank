# 🩸 bloodbank

**Live at [bloodbank.sh](https://bloodbank.sh)**

An unofficial package index for the [Blood programming language](https://blood-lang.org) —
every `package.blood` on GitHub, indexed and searchable, with the **capabilities** each
package requests (`caps: [.Fs, .Net, …]`) surfaced front and center.

Blood has no central registry yet (packages are added as `github:owner/repo@tag`), so
discovery is the gap this fills.

## Status

- ✅ **Index**: crawler + search + package pages (this repo, working)
- 🚧 **Playground**: compile-to-WASM sandbox, planned
- 🚧 **Docs**: rendered documentation per package, planned

## How it works

- `scripts/crawl.ts` finds every `package.blood` on GitHub (via the `gh` CLI), parses the
  manifests with a tolerant extractor (`src/lib/manifest.ts` — Blood is pre-alpha, syntax
  drifts), and upserts repos + packages into SQLite (`data/bloodbank.db`), then rebuilds
  the FTS5 search index.
- The site is SvelteKit v3 + better-sqlite3, server-rendered.
- Packages from `anomalyco/blood` itself are flagged **bundled** (they ship with the
  toolchain and are depended on by bare name); forks are skipped.

## Develop

```sh
npm install
npm run crawl   # needs an authenticated `gh` CLI
npm run dev
```

## Notes

Blood is early pre-alpha with no backward compatibility before 1.0; this index and its
manifest parser will chase the language. Not affiliated with Anomaly.
