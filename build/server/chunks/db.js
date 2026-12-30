import Database from "better-sqlite3";
import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
// src/lib/server/db.ts
var DATA_DIR = process.env.BLOODBANK_DATA ?? path.resolve(process.cwd(), "data");
if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
var db = new Database(path.join(DATA_DIR, "bloodbank.db"));
db.pragma("journal_mode = WAL");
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
function rebuildFts() {
	db.exec(`INSERT INTO packages_fts(packages_fts) VALUES('delete-all');`);
	const rows = db.prepare(`SELECT p.id, p.name, p.summary, r.owner, r.name AS repo
			 FROM packages p JOIN repos r ON r.id = p.repo_id WHERE p.name IS NOT NULL`).all();
	const ins = db.prepare(`INSERT INTO packages_fts(rowid, name, summary, owner, repo) VALUES (?, ?, ?, ?, ?)`);
	db.transaction(() => {
		for (const r of rows) ins.run(r.id, r.name, r.summary ?? "", r.owner, r.repo);
	})();
}
export { rebuildFts as n, db as t };

//# sourceMappingURL=db.js.map