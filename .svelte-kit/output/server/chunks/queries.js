import { t as db } from "./db.js";
// src/lib/server/queries.ts
var CARD_SELECT = `
	SELECT p.name, p.summary, p.caps, p.has_ffi, p.bundled, p.dir,
	       r.owner, r.name AS repo, r.stars, r.latest_tag, r.pushed_at
	FROM packages p JOIN repos r ON r.id = p.repo_id
	WHERE p.name IS NOT NULL`;
function toCard(rowU) {
	const row = rowU;
	return {
		owner: row.owner,
		repo: row.repo,
		dir: row.dir,
		name: row.name,
		summary: row.summary ?? "",
		caps: JSON.parse(row.caps || "[]"),
		hasFfi: !!row.has_ffi,
		bundled: !!row.bundled,
		stars: row.stars,
		latestTag: row.latest_tag,
		pushedAt: row.pushed_at
	};
}
function stats() {
	return db.prepare(`SELECT (SELECT count(*) FROM packages WHERE name IS NOT NULL) AS packages,
			        (SELECT count(DISTINCT repo_id) FROM packages WHERE bundled = 0) AS repos,
			        (SELECT count(*) FROM packages WHERE bundled = 1) AS bundled`).get();
}
var REP_SELECT = `
	SELECT p.name, p.summary, p.caps, p.has_ffi, p.bundled, p.dir,
	       r.owner, r.name AS repo, r.stars, r.latest_tag, r.pushed_at
	FROM (
		SELECT *, ROW_NUMBER() OVER (PARTITION BY repo_id ORDER BY length(dir), dir) AS rn
		FROM packages WHERE name IS NOT NULL AND bundled = 0
	) p JOIN repos r ON r.id = p.repo_id
	WHERE p.rn = 1`;
function topCommunity(limit = 12) {
	return db.prepare(`${REP_SELECT} ORDER BY r.stars DESC, r.pushed_at DESC LIMIT ?`).all(limit).map(toCard);
}
function recentlyPushed(limit = 12) {
	return db.prepare(`${REP_SELECT} ORDER BY r.pushed_at DESC LIMIT ?`).all(limit).map(toCard);
}
function bundledPackages() {
	return db.prepare(`${CARD_SELECT} AND p.bundled = 1 AND p.dir LIKE 'pkg/%' ORDER BY p.name`).all().map(toCard);
}
function search(q, limit = 50) {
	const ftsQuery = q.replace(/['"]/g, " ").trim().split(/\s+/).filter(Boolean).map((t) => `"${t}"*`).join(" ");
	if (!ftsQuery) return [];
	const ids = db.prepare(`SELECT rowid FROM packages_fts WHERE packages_fts MATCH ? ORDER BY rank LIMIT ?`).all(ftsQuery, limit);
	if (ids.length === 0) return [];
	const placeholders = ids.map(() => "?").join(",");
	return db.prepare(`${CARD_SELECT} AND p.id IN (${placeholders})`).all(...ids.map((i) => i.rowid)).map(toCard).sort((a, b) => {
		return (a.name === q ? 0 : 1) - (b.name === q ? 0 : 1) || b.stars - a.stars;
	});
}
function getPackage(owner, repo, dir) {
	const row = db.prepare(`SELECT p.*, r.owner, r.name AS repo, r.full_name, r.description, r.stars,
			        r.license, r.default_branch, r.latest_tag, r.pushed_at
			 FROM packages p JOIN repos r ON r.id = p.repo_id
			 WHERE r.owner = ? AND r.name = ? AND p.dir = ?`).get(owner, repo, dir);
	if (!row) return null;
	return {
		...row,
		capsArr: JSON.parse(row.caps || "[]"),
		testCapsArr: JSON.parse(row.test_caps || "[]"),
		depsArr: JSON.parse(row.deps || "[]"),
		testDepsArr: JSON.parse(row.test_deps || "[]")
	};
}
function siblingPackages(owner, repo, excludeDir) {
	return db.prepare(`${CARD_SELECT} AND r.owner = ? AND r.name = ? AND p.dir != ? ORDER BY p.name`).all(owner, repo, excludeDir).map(toCard);
}
/** Packages that depend on `name` (bundled-name match) or on this repo (git match). */
function dependents(name, fullRepoName, ownPkgId) {
	return db.prepare(`${CARD_SELECT} AND p.id != ? AND (p.deps LIKE ? OR p.deps LIKE ?)
			 ORDER BY p.bundled ASC, r.stars DESC LIMIT 200`).all(ownPkgId, `%"name":"${name}"%`, `%github:${fullRepoName}%`).map(toCard);
}
/** Resolve a bundled dep name (e.g. "ui.doc" → the pkg/ui.doc or base "ui") to a link dir, if indexed. */
function bundledDirFor(name) {
	return db.prepare(`SELECT p.dir FROM packages p JOIN repos r ON r.id = p.repo_id
			 WHERE r.full_name = 'anomalyco/blood' AND p.name = ? LIMIT 1`).get(name)?.dir ?? null;
}
export { recentlyPushed as a, stats as c, getPackage as i, topCommunity as l, bundledPackages as n, search as o, dependents as r, siblingPackages as s, bundledDirFor as t };

//# sourceMappingURL=queries.js.map