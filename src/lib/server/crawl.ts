// Crawler: discovers Blood packages on GitHub and upserts them into SQLite.
// Auth: GITHUB_TOKEN env var (required for the code-search API). The CLI
// wrapper (scripts/crawl.ts) falls back to `gh auth token` locally.

import { db, rebuildFts } from './db';
import { parseManifest, docSummary } from '../manifest';

const API = 'https://api.github.com';

interface Hit {
	repoFullName: string;
	path: string;
}

async function gh(token: string, pathname: string): Promise<unknown> {
	const res = await fetch(`${API}${pathname}`, {
		headers: {
			authorization: `Bearer ${token}`,
			accept: 'application/vnd.github+json',
			'x-github-api-version': '2022-11-28',
			'user-agent': 'bloodbank-crawler'
		}
	});
	if (res.status === 403 || res.status === 429) {
		const reset = res.headers.get('x-ratelimit-reset');
		const waitMs = reset ? Math.max(0, Number(reset) * 1000 - Date.now()) + 1000 : 60_000;
		if (waitMs < 120_000) {
			await new Promise((r) => setTimeout(r, waitMs));
			return gh(token, pathname);
		}
	}
	if (!res.ok) throw new Error(`GitHub ${res.status} for ${pathname}`);
	return res.json();
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const MAX_BLOOD_FILE = 2 * 1024 * 1024; // skip generated monsters

// Bump to force a source rescan (line counts + API extraction) on the next crawl.
export const SCAN_VERSION = 3;

function countLines(text: string): number {
	if (!text.length) return 0;
	return text.split('\n').length - (text.endsWith('\n') ? 1 : 0);
}

export interface ExtractedItem {
	kind: string;
	name: string;
	signature: string;
	doc: string;
}

/** Cut a declaration at its body brace, keeping `needs { … }` / `fails { … }` clauses. */
function trimBody(sig: string): { sig: string; sawBody: boolean } {
	let i = 0;
	while (i < sig.length) {
		if (sig[i] === '{') {
			const before = sig.slice(0, i).trimEnd();
			if (/\b(needs|fails)$/.test(before)) {
				let depth = 1;
				let j = i + 1;
				while (j < sig.length && depth > 0) {
					if (sig[j] === '{') depth++;
					else if (sig[j] === '}') depth--;
					j++;
				}
				if (depth > 0) return { sig: sig.trim(), sawBody: false }; // clause continues next line
				i = j;
				continue;
			}
			return { sig: sig.slice(0, i).trim(), sawBody: true };
		}
		i++;
	}
	return { sig: sig.trim(), sawBody: false };
}

/** Pull public API declarations (+ their /// docs) out of a Blood source file. */
export function extractApi(text: string): ExtractedItem[] {
	const DECL = /^\s*pub\s+(fn|struct|enum|trait|type|const|union)\s+([A-Za-z_][A-Za-z0-9_]*)/;
	const lines = text.split('\n');
	const items: ExtractedItem[] = [];
	let docBuf: string[] = [];
	for (let i = 0; i < lines.length && items.length < 500; i++) {
		const line = lines[i];
		const dm = line.match(/^\s*\/\/\/ ?(.*)$/);
		if (dm) {
			docBuf.push(dm[1]);
			continue;
		}
		const m = line.match(DECL);
		if (m) {
			// Signature: this line, continued while it hasn't opened a body.
			let sig = line.trim();
			let j = i;
			let cut = trimBody(sig);
			while (!cut.sawBody && !/;\s*$/.test(sig) && j + 1 < lines.length && j - i < 8) {
				const nxt = lines[++j].trim();
				if (!nxt) break;
				sig += ' ' + nxt;
				cut = trimBody(sig);
			}
			sig = cut.sig.replace(/;$/, '').replace(/\s+/g, ' ').trim();
			items.push({
				kind: m[1],
				name: m[2],
				signature: sig.slice(0, 400),
				doc: docBuf.join('\n').trim().slice(0, 4000)
			});
			docBuf = [];
		} else if (line.trim() !== '') {
			docBuf = [];
		}
	}
	return items;
}

/** Scan all *.blood files in a repo: line counts + API extraction. One tree call, then raw fetches. */
async function scanBloodSources(
	token: string,
	fullName: string,
	branch: string
): Promise<{ loc: number; files: number; apis: { file: string; items: ExtractedItem[] }[] }> {
	const tree = (await gh(
		token,
		`/repos/${fullName}/git/trees/${encodeURIComponent(branch)}?recursive=1`
	)) as { tree: { path: string; type: string; size?: number }[]; truncated?: boolean };
	const blobs = tree.tree.filter(
		(t) => t.type === 'blob' && t.path.endsWith('.blood') && (t.size ?? 0) <= MAX_BLOOD_FILE
	);
	let loc = 0;
	let files = 0;
	const apis: { file: string; items: ExtractedItem[] }[] = [];
	const queue = [...blobs];
	const worker = async () => {
		for (let b = queue.shift(); b; b = queue.shift()) {
			const res = await fetch(
				`https://raw.githubusercontent.com/${fullName}/${encodeURIComponent(branch)}/${encodeURI(b.path)}`,
				{ headers: { 'user-agent': 'bloodbank-crawler' } }
			);
			if (!res.ok) continue;
			const text = await res.text();
			loc += countLines(text);
			files++;
			const items = extractApi(text);
			if (items.length > 0) apis.push({ file: b.path, items });
		}
	};
	await Promise.all(Array.from({ length: 8 }, worker));
	return { loc, files, apis };
}

async function searchHits(token: string): Promise<Hit[]> {
	const hits: Hit[] = [];
	for (let page = 1; page <= 10; page++) {
		const data = (await gh(
			token,
			`/search/code?q=${encodeURIComponent('filename:package.blood')}&per_page=100&page=${page}`
		)) as { items: { path: string; repository: { full_name: string } }[]; total_count: number };
		for (const it of data.items) {
			hits.push({ repoFullName: it.repository.full_name, path: it.path });
		}
		if (page * 100 >= Math.min(data.total_count, 1000) || data.items.length === 0) break;
		await sleep(7000); // code search: ~10 requests/min
	}
	return hits;
}

const upsertRepo = db.prepare(`
	INSERT INTO repos (full_name, owner, name, description, stars, license, default_branch, latest_tag, pushed_at, fetched_at)
	VALUES (@full_name, @owner, @name, @description, @stars, @license, @default_branch, @latest_tag, @pushed_at, @fetched_at)
	ON CONFLICT(full_name) DO UPDATE SET
		description=excluded.description, stars=excluded.stars, license=excluded.license,
		default_branch=excluded.default_branch, latest_tag=excluded.latest_tag,
		pushed_at=excluded.pushed_at, fetched_at=excluded.fetched_at
	RETURNING id
`);

const getLocState = db.prepare(
	`SELECT loc, loc_pushed_at, mirror, scan_version FROM repos WHERE id = ?`
);
const setLoc = db.prepare(
	`UPDATE repos SET loc = ?, blood_files = ?, loc_pushed_at = ?, scan_version = ? WHERE id = ?`
);
const delApiForRepo = db.prepare(
	`DELETE FROM api_items WHERE package_id IN (SELECT id FROM packages WHERE repo_id = ?)`
);
const insApi = db.prepare(
	`INSERT INTO api_items (package_id, file, kind, name, signature, doc) VALUES (?, ?, ?, ?, ?, ?)`
);
const pkgDirsForRepo = db.prepare(
	`SELECT id, dir FROM packages WHERE repo_id = ? AND name IS NOT NULL`
);

/** Assign scanned API items to the repo's packages by longest matching dir prefix. */
const storeApis = db.transaction(
	(repoId: number, apis: { file: string; items: ExtractedItem[] }[]) => {
		delApiForRepo.run(repoId);
		const pkgs = (pkgDirsForRepo.all(repoId) as { id: number; dir: string }[]).sort(
			(a, b) => b.dir.length - a.dir.length
		);
		let stored = 0;
		for (const { file, items } of apis) {
			const owner = pkgs.find((p) => p.dir === '' || file.startsWith(p.dir + '/'));
			if (!owner) continue;
			for (const it of items) {
				insApi.run(owner.id, file, it.kind, it.name, it.signature, it.doc || null);
				stored++;
			}
		}
		return stored;
	}
);

/** Toolchain mirrors: a repo (other than anomalyco/blood) whose packages
 * heavily overlap bundled package names is a copy, not an ecosystem entry. */
function markMirrors() {
	db.exec(`
		UPDATE repos SET mirror = CASE
			WHEN full_name <> 'anomalyco/blood' AND (
				SELECT count(*) FROM packages p
				WHERE p.repo_id = repos.id
				  AND p.name IN (SELECT name FROM packages WHERE bundled = 1)
			) >= 10 THEN 1 ELSE 0 END
	`);
}

const upsertPkg = db.prepare(`
	INSERT INTO packages (repo_id, path, dir, name, doc, summary, caps, test_caps, deps, test_deps, has_ffi, bundled, raw)
	VALUES (@repo_id, @path, @dir, @name, @doc, @summary, @caps, @test_caps, @deps, @test_deps, @has_ffi, @bundled, @raw)
	ON CONFLICT(repo_id, path) DO UPDATE SET
		name=excluded.name, doc=excluded.doc, summary=excluded.summary, caps=excluded.caps,
		test_caps=excluded.test_caps, deps=excluded.deps, test_deps=excluded.test_deps,
		has_ffi=excluded.has_ffi, bundled=excluded.bundled, raw=excluded.raw
`);

export async function runCrawl(token: string, log: (msg: string) => void = console.log) {
	log('searching GitHub for package.blood files…');
	const hits = await searchHits(token);
	const byRepo = new Map<string, string[]>();
	for (const h of hits) {
		const list = byRepo.get(h.repoFullName) ?? [];
		list.push(h.path);
		byRepo.set(h.repoFullName, list);
	}
	log(`${hits.length} manifests across ${byRepo.size} repos`);

	for (const [fullName, paths] of byRepo) {
		try {
			const meta = (await gh(token, `/repos/${fullName}`)) as Record<string, any>;
			if (meta.fork) continue;
			let latestTag: string | null = null;
			try {
				const tags = (await gh(token, `/repos/${fullName}/tags?per_page=1`)) as {
					name: string;
				}[];
				latestTag = tags[0]?.name ?? null;
			} catch {
				/* no tags */
			}
			const repoId = (
				upsertRepo.get({
					full_name: fullName,
					owner: meta.owner.login,
					name: meta.name,
					description: meta.description ?? null,
					stars: meta.stargazers_count ?? 0,
					license: meta.license?.spdx_id ?? null,
					default_branch: meta.default_branch ?? null,
					latest_tag: latestTag,
					pushed_at: meta.pushed_at ?? null,
					fetched_at: new Date().toISOString()
				}) as { id: number }
			).id;

			const locState = getLocState.get(repoId) as {
				loc: number | null;
				loc_pushed_at: string | null;
				mirror: number;
				scan_version: number;
			};
			let scanned: Awaited<ReturnType<typeof scanBloodSources>> | null = null;
			const needsScan =
				locState.mirror !== 1 &&
				(locState.loc === null ||
					locState.loc_pushed_at !== (meta.pushed_at ?? null) ||
					locState.scan_version !== SCAN_VERSION);
			if (needsScan) {
				try {
					scanned = await scanBloodSources(token, fullName, meta.default_branch ?? 'main');
					setLoc.run(scanned.loc, scanned.files, meta.pushed_at ?? null, SCAN_VERSION, repoId);
					log(`  loc: ${scanned.loc} lines across ${scanned.files} .blood files`);
				} catch (e) {
					log(`  ! scan ${fullName}: ${(e as Error).message.slice(0, 120)}`);
				}
			}

			const bundled = fullName === 'anomalyco/blood' ? 1 : 0;
			for (const p of paths) {
				try {
					const file = (await gh(
						token,
						`/repos/${fullName}/contents/${encodeURI(p)}`
					)) as { content: string };
					const raw = Buffer.from(file.content, 'base64').toString('utf8');
					const m = parseManifest(raw);
					upsertPkg.run({
						repo_id: repoId,
						path: p,
						dir: p.replace(/\/?package\.blood$/, ''),
						name: m.name,
						doc: m.doc,
						summary: docSummary(m.doc) || meta.description || '',
						caps: JSON.stringify(m.caps),
						test_caps: JSON.stringify(m.testCaps),
						deps: JSON.stringify(m.deps),
						test_deps: JSON.stringify(m.testDeps),
						has_ffi: m.hasFfi ? 1 : 0,
						bundled,
						raw
					});
				} catch (e) {
					log(`  ! ${fullName}/${p}: ${(e as Error).message.slice(0, 120)}`);
				}
				await sleep(120);
			}
			if (scanned && scanned.apis.length > 0) {
				const stored = storeApis(repoId, scanned.apis);
				if (stored > 0) log(`  api: ${stored} public items`);
			}
			log(`✓ ${fullName} (${paths.length})`);
		} catch (e) {
			log(`! ${fullName}: ${(e as Error).message.slice(0, 120)}`);
		}
		await sleep(200);
	}

	markMirrors();
	rebuildFts();
	const counts = db
		.prepare(
			`SELECT (SELECT count(*) FROM repos) AS repos, (SELECT count(*) FROM packages) AS pkgs`
		)
		.get() as { repos: number; pkgs: number };
	log(`done: ${counts.repos} repos, ${counts.pkgs} packages`);
	return counts;
}
