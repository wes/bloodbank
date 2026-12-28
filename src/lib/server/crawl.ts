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

function countLines(text: string): number {
	if (!text.length) return 0;
	return text.split('\n').length - (text.endsWith('\n') ? 1 : 0);
}

/** Count lines across all *.blood files in a repo: one tree call, then raw fetches. */
async function countBloodLines(
	token: string,
	fullName: string,
	branch: string
): Promise<{ loc: number; files: number }> {
	const tree = (await gh(
		token,
		`/repos/${fullName}/git/trees/${encodeURIComponent(branch)}?recursive=1`
	)) as { tree: { path: string; type: string; size?: number }[]; truncated?: boolean };
	const blobs = tree.tree.filter(
		(t) => t.type === 'blob' && t.path.endsWith('.blood') && (t.size ?? 0) <= MAX_BLOOD_FILE
	);
	let loc = 0;
	let files = 0;
	const queue = [...blobs];
	const worker = async () => {
		for (let b = queue.shift(); b; b = queue.shift()) {
			const res = await fetch(
				`https://raw.githubusercontent.com/${fullName}/${encodeURIComponent(branch)}/${encodeURI(b.path)}`,
				{ headers: { 'user-agent': 'bloodbank-crawler' } }
			);
			if (!res.ok) continue;
			loc += countLines(await res.text());
			files++;
		}
	};
	await Promise.all(Array.from({ length: 8 }, worker));
	return { loc, files };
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

const getLocState = db.prepare(`SELECT loc, loc_pushed_at FROM repos WHERE id = ?`);
const setLoc = db.prepare(
	`UPDATE repos SET loc = ?, blood_files = ?, loc_pushed_at = ? WHERE id = ?`
);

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
			};
			if (locState.loc === null || locState.loc_pushed_at !== (meta.pushed_at ?? null)) {
				try {
					const { loc, files } = await countBloodLines(
						token,
						fullName,
						meta.default_branch ?? 'main'
					);
					setLoc.run(loc, files, meta.pushed_at ?? null, repoId);
					log(`  loc: ${loc} lines across ${files} .blood files`);
				} catch (e) {
					log(`  ! loc ${fullName}: ${(e as Error).message.slice(0, 120)}`);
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
			log(`✓ ${fullName} (${paths.length})`);
		} catch (e) {
			log(`! ${fullName}: ${(e as Error).message.slice(0, 120)}`);
		}
		await sleep(200);
	}

	rebuildFts();
	const counts = db
		.prepare(
			`SELECT (SELECT count(*) FROM repos) AS repos, (SELECT count(*) FROM packages) AS pkgs`
		)
		.get() as { repos: number; pkgs: number };
	log(`done: ${counts.repos} repos, ${counts.pkgs} packages`);
	return counts;
}
