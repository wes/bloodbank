import Database from 'better-sqlite3';
import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';

const DATA_DIR = process.env.BLOODBANK_DATA ?? path.resolve(process.cwd(), 'data');
if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });

export const db = new Database(path.join(DATA_DIR, 'bloodbank.db'));
db.pragma('journal_mode = WAL');

db.exec(`
CREATE TABLE IF NOT EXISTS repos (
  id INTEGER PRIMARY KEY,
  full_name TEXT UNIQUE NOT NULL,
  owner TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  stars INTEGER DEFAULT 0,
  license TEXT,
  default_branch TEXT,
  latest_tag TEXT,
  pushed_at TEXT,
  fetched_at TEXT
);

CREATE TABLE IF NOT EXISTS packages (
  id INTEGER PRIMARY KEY,
  repo_id INTEGER NOT NULL REFERENCES repos(id) ON DELETE CASCADE,
  path TEXT NOT NULL,          -- path of package.blood within the repo
  dir TEXT NOT NULL,           -- directory containing it ('' for repo root)
  name TEXT,
  doc TEXT,
  summary TEXT,
  caps TEXT,                   -- JSON array
  test_caps TEXT,              -- JSON array
  deps TEXT,                   -- JSON array of {name, source, git?}
  test_deps TEXT,              -- JSON array
  has_ffi INTEGER DEFAULT 0,
  bundled INTEGER DEFAULT 0,   -- ships with the toolchain (anomalyco/blood)
  raw TEXT,
  UNIQUE(repo_id, path)
);

CREATE VIRTUAL TABLE IF NOT EXISTS packages_fts USING fts5(
  name, summary, owner, repo,
  content='', tokenize='unicode61'
);
`);

db.exec(`
CREATE TABLE IF NOT EXISTS api_items (
  id INTEGER PRIMARY KEY,
  package_id INTEGER NOT NULL REFERENCES packages(id) ON DELETE CASCADE,
  file TEXT NOT NULL,              -- path of the .blood source within the repo
  kind TEXT NOT NULL,              -- fn | struct | enum | trait | type | const | union
  name TEXT NOT NULL,
  signature TEXT NOT NULL,
  doc TEXT
);
CREATE INDEX IF NOT EXISTS api_items_pkg ON api_items(package_id);
`);

// Migrations: lines-of-Blood counts per repo (loc_pushed_at caches which
// commit state the count reflects, so unchanged repos are not recounted).
// mirror: wholesale copies of the toolchain repo, excluded from the index.
// scan_version: bump SCAN_VERSION in crawl.ts to force a source rescan.
for (const col of [
	'loc INTEGER',
	'blood_files INTEGER',
	'loc_pushed_at TEXT',
	'mirror INTEGER DEFAULT 0',
	'scan_version INTEGER DEFAULT 0'
]) {
	try {
		db.exec(`ALTER TABLE repos ADD COLUMN ${col}`);
	} catch {
		/* already added */
	}
}

export interface RepoRow {
	id: number;
	full_name: string;
	owner: string;
	name: string;
	description: string | null;
	stars: number;
	license: string | null;
	default_branch: string | null;
	latest_tag: string | null;
	pushed_at: string | null;
	fetched_at: string | null;
	loc: number | null;
	blood_files: number | null;
	loc_pushed_at: string | null;
	mirror: number;
	scan_version: number;
}

export interface PackageRow {
	id: number;
	repo_id: number;
	path: string;
	dir: string;
	name: string | null;
	doc: string;
	summary: string;
	caps: string;
	test_caps: string;
	deps: string;
	test_deps: string;
	has_ffi: number;
	bundled: number;
	raw: string;
}

export function rebuildFts() {
	db.exec(`INSERT INTO packages_fts(packages_fts) VALUES('delete-all');`);
	const rows = db
		.prepare(
			`SELECT p.id, p.name, p.summary, r.owner, r.name AS repo
			 FROM packages p JOIN repos r ON r.id = p.repo_id
			 WHERE p.name IS NOT NULL AND r.mirror = 0`
		)
		.all() as { id: number; name: string; summary: string; owner: string; repo: string }[];
	const ins = db.prepare(
		`INSERT INTO packages_fts(rowid, name, summary, owner, repo) VALUES (?, ?, ?, ?, ?)`
	);
	const tx = db.transaction(() => {
		for (const r of rows) ins.run(r.id, r.name, r.summary ?? '', r.owner, r.repo);
	});
	tx();
}
