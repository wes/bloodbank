// Bloodbank crawler: discovers Blood packages on GitHub via `gh` (the user's
// authenticated GitHub CLI), parses their package.blood manifests, and upserts
// them into the local SQLite database.
//
// Usage: npm run crawl

import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { db, rebuildFts } from '../src/lib/server/db.ts';
import { parseManifest, docSummary } from '../src/lib/manifest.ts';

const exec = promisify(execFile);

async function gh(args: string[]): Promise<string> {
	const { stdout } = await exec('gh', args, { maxBuffer: 32 * 1024 * 1024 });
	return stdout;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

interface Hit {
	repository: { nameWithOwner: string };
	path: string;
}

async function searchHits(): Promise<Hit[]> {
	const out = await gh([
		'search',
		'code',
		'--filename',
		'package.blood',
		'--limit',
		'500',
		'--json',
		'repository,path'
	]);
	return JSON.parse(out) as Hit[];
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

const upsertPkg = db.prepare(`
	INSERT INTO packages (repo_id, path, dir, name, doc, summary, caps, test_caps, deps, test_deps, has_ffi, bundled, raw)
	VALUES (@repo_id, @path, @dir, @name, @doc, @summary, @caps, @test_caps, @deps, @test_deps, @has_ffi, @bundled, @raw)
	ON CONFLICT(repo_id, path) DO UPDATE SET
		name=excluded.name, doc=excluded.doc, summary=excluded.summary, caps=excluded.caps,
		test_caps=excluded.test_caps, deps=excluded.deps, test_deps=excluded.test_deps,
		has_ffi=excluded.has_ffi, bundled=excluded.bundled, raw=excluded.raw
`);

async function main() {
	console.log('Searching GitHub for package.blood files…');
	const hits = await searchHits();
	const byRepo = new Map<string, string[]>();
	for (const h of hits) {
		const list = byRepo.get(h.repository.nameWithOwner) ?? [];
		list.push(h.path);
		byRepo.set(h.repository.nameWithOwner, list);
	}
	console.log(`${hits.length} manifests across ${byRepo.size} repos`);

	for (const [fullName, paths] of byRepo) {
		try {
			const meta = JSON.parse(await gh(['api', `repos/${fullName}`]));
			if (meta.fork) {
				console.log(`skip fork ${fullName}`);
				continue;
			}
			let latestTag: string | null = null;
			try {
				const tags = JSON.parse(await gh(['api', `repos/${fullName}/tags?per_page=1`]));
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

			const bundled = fullName === 'anomalyco/blood' ? 1 : 0;
			for (const p of paths) {
				try {
					const file = JSON.parse(
						await gh(['api', `repos/${fullName}/contents/${encodeURI(p)}`])
					);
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
					console.warn(`  ! ${fullName}/${p}: ${(e as Error).message.slice(0, 120)}`);
				}
				await sleep(150);
			}
			console.log(`✓ ${fullName} (${paths.length} manifests)`);
		} catch (e) {
			console.warn(`! ${fullName}: ${(e as Error).message.slice(0, 120)}`);
		}
		await sleep(250);
	}

	rebuildFts();
	const counts = db
		.prepare(
			`SELECT (SELECT count(*) FROM repos) AS repos, (SELECT count(*) FROM packages) AS pkgs`
		)
		.get();
	console.log('Done.', counts);
}

main();
