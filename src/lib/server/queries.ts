import { db, type PackageRow, type RepoRow } from './db';

export interface PackageCard {
	owner: string;
	repo: string;
	dir: string;
	name: string;
	summary: string;
	caps: string[];
	hasFfi: boolean;
	bundled: boolean;
	stars: number;
	latestTag: string | null;
	pushedAt: string | null;
}

const CARD_SELECT = `
	SELECT p.name, p.summary, p.caps, p.has_ffi, p.bundled, p.dir,
	       r.owner, r.name AS repo, r.stars, r.latest_tag, r.pushed_at
	FROM packages p JOIN repos r ON r.id = p.repo_id
	WHERE p.name IS NOT NULL AND r.mirror = 0`;

function toCard(rowU: unknown): PackageCard {
	const row = rowU as Record<string, unknown>;
	return {
		owner: row.owner as string,
		repo: row.repo as string,
		dir: row.dir as string,
		name: row.name as string,
		summary: (row.summary as string) ?? '',
		caps: JSON.parse((row.caps as string) || '[]'),
		hasFfi: !!row.has_ffi,
		bundled: !!row.bundled,
		stars: row.stars as number,
		latestTag: row.latest_tag as string | null,
		pushedAt: row.pushed_at as string | null
	};
}

export function stats() {
	return db
		.prepare(
			`SELECT (SELECT count(*) FROM packages p JOIN repos r ON r.id = p.repo_id
			         WHERE p.name IS NOT NULL AND r.mirror = 0) AS packages,
			        (SELECT count(DISTINCT p.repo_id) FROM packages p JOIN repos r ON r.id = p.repo_id
			         WHERE p.bundled = 0 AND r.mirror = 0) AS repos,
			        (SELECT count(*) FROM packages WHERE bundled = 1) AS bundled,
			        (SELECT coalesce(sum(loc), 0) FROM repos WHERE mirror = 0) AS bloodLines`
		)
		.get() as { packages: number; repos: number; bundled: number; bloodLines: number };
}

// One representative package per repo: the root package if there is one,
// otherwise the least-nested manifest.
const REP_SELECT = `
	SELECT p.name, p.summary, p.caps, p.has_ffi, p.bundled, p.dir,
	       r.owner, r.name AS repo, r.stars, r.latest_tag, r.pushed_at
	FROM (
		SELECT *, ROW_NUMBER() OVER (PARTITION BY repo_id ORDER BY length(dir), dir) AS rn
		FROM packages WHERE name IS NOT NULL AND bundled = 0
	) p JOIN repos r ON r.id = p.repo_id
	WHERE p.rn = 1 AND r.mirror = 0`;

export function topCommunity(limit = 12): PackageCard[] {
	return db
		.prepare(`${REP_SELECT} ORDER BY r.stars DESC, r.pushed_at DESC LIMIT ?`)
		.all(limit)
		.map(toCard);
}

export function recentlyPushed(limit = 12): PackageCard[] {
	return db
		.prepare(`${REP_SELECT} ORDER BY r.pushed_at DESC LIMIT ?`)
		.all(limit)
		.map(toCard);
}

export function bundledPackages(): PackageCard[] {
	return db
		.prepare(`${CARD_SELECT} AND p.bundled = 1 AND p.dir LIKE 'pkg/%' ORDER BY p.name`)
		.all()
		.map(toCard);
}

export function search(q: string, limit = 50): PackageCard[] {
	const ftsQuery = q
		.replace(/['"]/g, ' ')
		.trim()
		.split(/\s+/)
		.filter(Boolean)
		.map((t) => `"${t}"*`)
		.join(' ');
	if (!ftsQuery) return [];
	const ids = db
		.prepare(`SELECT rowid FROM packages_fts WHERE packages_fts MATCH ? ORDER BY rank LIMIT ?`)
		.all(ftsQuery, limit) as { rowid: number }[];
	if (ids.length === 0) return [];
	const placeholders = ids.map(() => '?').join(',');
	const rows = db
		.prepare(`${CARD_SELECT} AND p.id IN (${placeholders})`)
		.all(...ids.map((i) => i.rowid)) as Record<string, unknown>[];
	return rows
		.map(toCard)
		.sort((a, b) => {
			// bundled first on exact name hit, then stars
			const aExact = a.name === q ? 0 : 1;
			const bExact = b.name === q ? 0 : 1;
			return aExact - bExact || b.stars - a.stars;
		});
}

export function getPackage(owner: string, repo: string, dir: string) {
	const row = db
		.prepare(
			`SELECT p.*, r.owner, r.name AS repo, r.full_name, r.description, r.stars,
			        r.license, r.default_branch, r.latest_tag, r.pushed_at
			 FROM packages p JOIN repos r ON r.id = p.repo_id
			 WHERE r.owner = ? AND r.name = ? AND p.dir = ? AND r.mirror = 0`
		)
		.get(owner, repo, dir) as (PackageRow & RepoRow & { repo: string }) | undefined;
	if (!row) return null;
	return {
		...row,
		capsArr: JSON.parse(row.caps || '[]') as string[],
		testCapsArr: JSON.parse(row.test_caps || '[]') as string[],
		depsArr: JSON.parse(row.deps || '[]') as { name: string; source: string; git?: string }[],
		testDepsArr: JSON.parse(row.test_deps || '[]') as { name: string; source: string }[]
	};
}

export function siblingPackages(owner: string, repo: string, excludeDir: string): PackageCard[] {
	return db
		.prepare(`${CARD_SELECT} AND r.owner = ? AND r.name = ? AND p.dir != ? ORDER BY p.name`)
		.all(owner, repo, excludeDir)
		.map(toCard);
}

/** Packages that depend on `name` (bundled-name match) or on this repo (git match). */
export function dependents(name: string, fullRepoName: string, ownPkgId: number): PackageCard[] {
	return db
		.prepare(
			`${CARD_SELECT} AND p.id != ? AND (p.deps LIKE ? OR p.deps LIKE ?)
			 ORDER BY p.bundled ASC, r.stars DESC LIMIT 200`
		)
		.all(ownPkgId, `%"name":"${name}"%`, `%github:${fullRepoName}%`)
		.map(toCard);
}

export interface ApiItem {
	file: string;
	kind: string;
	name: string;
	signature: string;
	doc: string | null;
}

export function apiItems(packageId: number): ApiItem[] {
	return db
		.prepare(
			`SELECT file, kind, name, signature, doc FROM api_items
			 WHERE package_id = ? ORDER BY file, id`
		)
		.all(packageId) as ApiItem[];
}

export function apiCount(packageId: number): number {
	const row = db
		.prepare(`SELECT count(*) AS n FROM api_items WHERE package_id = ?`)
		.get(packageId) as { n: number };
	return row.n;
}

/** Packages that have documented API items, for the /docs landing page. */
export function apiOverview(limit = 300): (PackageCard & { apiCount: number })[] {
	return db
		.prepare(
			`SELECT p.name, p.summary, p.caps, p.has_ffi, p.bundled, p.dir,
			        r.owner, r.name AS repo, r.stars, r.latest_tag, r.pushed_at,
			        count(a.id) AS api_count
			 FROM api_items a
			 JOIN packages p ON p.id = a.package_id
			 JOIN repos r ON r.id = p.repo_id
			 WHERE p.name IS NOT NULL AND r.mirror = 0
			 GROUP BY a.package_id
			 ORDER BY p.bundled DESC, r.stars DESC, p.name
			 LIMIT ?`
		)
		.all(limit)
		.map((row) => ({
			...toCard(row),
			apiCount: (row as Record<string, unknown>).api_count as number
		}));
}

/** Resolve a bundled dep name (e.g. "ui.doc" → the pkg/ui.doc or base "ui") to a link dir, if indexed. */
export function bundledDirFor(name: string): string | null {
	const row = db
		.prepare(
			`SELECT p.dir FROM packages p JOIN repos r ON r.id = p.repo_id
			 WHERE r.full_name = 'anomalyco/blood' AND p.name = ? LIMIT 1`
		)
		.get(name) as { dir: string } | undefined;
	return row?.dir ?? null;
}
