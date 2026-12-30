import { n as rebuildFts, t as db } from "../chunks/db.js";
import { t as building } from "../chunks/server.js";
// src/lib/manifest.ts
function extractBalanced(src, openIdx, open, close) {
	let depth = 0;
	for (let i = openIdx; i < src.length; i++) {
		const ch = src[i];
		if (ch === open) depth++;
		else if (ch === close) {
			depth--;
			if (depth === 0) return src.slice(openIdx + 1, i);
		}
	}
	return null;
}
function fieldArray(body, field) {
	const m = new RegExp(`(?:^|[\\s{,])${field}\\s*:\\s*\\[`).exec(body);
	if (!m) return null;
	return extractBalanced(body, m.index + m[0].length - 1, "[", "]");
}
function parseCaps(raw) {
	if (!raw) return [];
	return raw.split(",").map((s) => s.trim()).filter((s) => s.startsWith("."));
}
function parseDeps(raw) {
	if (!raw) return [];
	const deps = [];
	const re = /Dep\s*\{/g;
	let m;
	while (m = re.exec(raw)) {
		const body = extractBalanced(raw, m.index + m[0].length - 1, "{", "}");
		if (!body) continue;
		const name = /name\s*:\s*"([^"]+)"/.exec(body)?.[1];
		if (!name) continue;
		const dep = {
			name,
			source: "bundled"
		};
		if (/source\s*:\s*\.Path/.test(body)) dep.source = "path";
		if (/source\s*:\s*\.Git/.test(body)) {
			dep.source = "git";
			dep.git = /"((?:github:)[^"]+)"/.exec(body)?.[1];
		}
		deps.push(dep);
	}
	return deps;
}
function parseManifest(src) {
	const docLines = [];
	for (const line of src.split("\n")) {
		const t = line.trim();
		if (t.startsWith("///")) docLines.push(t.replace(/^\/\/\/\s?/, ""));
		else if (t === "" && docLines.length === 0) continue;
		else if (t.startsWith("//")) continue;
		else break;
	}
	const pkgIdx = src.search(/Package\s*\{/);
	let body = "";
	if (pkgIdx >= 0) body = extractBalanced(src, src.indexOf("{", pkgIdx), "{", "}") ?? "";
	const ffiMatch = /ffi\s*:\s*(\.?\w+)/.exec(body);
	return {
		name: /name\s*:\s*"([^"]+)"/.exec(body)?.[1] ?? null,
		doc: docLines.join("\n").trim(),
		caps: parseCaps(fieldArray(body, "caps")),
		testCaps: parseCaps(fieldArray(body, "test_caps")),
		deps: parseDeps(fieldArray(body, "deps")),
		testDeps: parseDeps(fieldArray(body, "test_deps")),
		hasFfi: !!ffiMatch && ffiMatch[1] !== ".None"
	};
}
/** First sentence-ish summary of a doc comment, markdown-ish stripped. */
function docSummary(doc) {
	const firstPara = doc.replace(/[^.!?\n]*EARLY PRE-ALPHA[^.!?]*[.!?]\s*/gi, "").replace(/[^.!?\n]*\bUNAUDITED\b[^.!?]*[.!?]\s*/gi, "").replace(/\s*Do not use (them |it )?in production\.\s*/gi, " ").replace(/\s*(Their |Its |The )?APIs? will change\.\s*/gi, " ").replace(/`/g, "").trim().split(/\n\s*\n/)[0]?.replace(/\n/g, " ") ?? "";
	return firstPara.length > 220 ? firstPara.slice(0, 217) + "…" : firstPara;
}
// src/lib/server/crawl.ts
var API = "https://api.github.com";
async function gh(token, pathname) {
	const res = await fetch(`${API}${pathname}`, { headers: {
		authorization: `Bearer ${token}`,
		accept: "application/vnd.github+json",
		"x-github-api-version": "2022-11-28",
		"user-agent": "bloodbank-crawler"
	} });
	if (res.status === 403 || res.status === 429) {
		const reset = res.headers.get("x-ratelimit-reset");
		const waitMs = reset ? Math.max(0, Number(reset) * 1e3 - Date.now()) + 1e3 : 6e4;
		if (waitMs < 12e4) {
			await new Promise((r) => setTimeout(r, waitMs));
			return gh(token, pathname);
		}
	}
	if (!res.ok) throw new Error(`GitHub ${res.status} for ${pathname}`);
	return res.json();
}
var sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function searchHits(token) {
	const hits = [];
	for (let page = 1; page <= 10; page++) {
		const data = await gh(token, `/search/code?q=${encodeURIComponent("filename:package.blood")}&per_page=100&page=${page}`);
		for (const it of data.items) hits.push({
			repoFullName: it.repository.full_name,
			path: it.path
		});
		if (page * 100 >= Math.min(data.total_count, 1e3) || data.items.length === 0) break;
		await sleep(7e3);
	}
	return hits;
}
var upsertRepo = db.prepare(`
	INSERT INTO repos (full_name, owner, name, description, stars, license, default_branch, latest_tag, pushed_at, fetched_at)
	VALUES (@full_name, @owner, @name, @description, @stars, @license, @default_branch, @latest_tag, @pushed_at, @fetched_at)
	ON CONFLICT(full_name) DO UPDATE SET
		description=excluded.description, stars=excluded.stars, license=excluded.license,
		default_branch=excluded.default_branch, latest_tag=excluded.latest_tag,
		pushed_at=excluded.pushed_at, fetched_at=excluded.fetched_at
	RETURNING id
`);
var upsertPkg = db.prepare(`
	INSERT INTO packages (repo_id, path, dir, name, doc, summary, caps, test_caps, deps, test_deps, has_ffi, bundled, raw)
	VALUES (@repo_id, @path, @dir, @name, @doc, @summary, @caps, @test_caps, @deps, @test_deps, @has_ffi, @bundled, @raw)
	ON CONFLICT(repo_id, path) DO UPDATE SET
		name=excluded.name, doc=excluded.doc, summary=excluded.summary, caps=excluded.caps,
		test_caps=excluded.test_caps, deps=excluded.deps, test_deps=excluded.test_deps,
		has_ffi=excluded.has_ffi, bundled=excluded.bundled, raw=excluded.raw
`);
async function runCrawl(token, log = console.log) {
	log("searching GitHub for package.blood files…");
	const hits = await searchHits(token);
	const byRepo = /* @__PURE__ */ new Map();
	for (const h of hits) {
		const list = byRepo.get(h.repoFullName) ?? [];
		list.push(h.path);
		byRepo.set(h.repoFullName, list);
	}
	log(`${hits.length} manifests across ${byRepo.size} repos`);
	for (const [fullName, paths] of byRepo) {
		try {
			const meta = await gh(token, `/repos/${fullName}`);
			if (meta.fork) continue;
			let latestTag = null;
			try {
				latestTag = (await gh(token, `/repos/${fullName}/tags?per_page=1`))[0]?.name ?? null;
			} catch {}
			const repoId = upsertRepo.get({
				full_name: fullName,
				owner: meta.owner.login,
				name: meta.name,
				description: meta.description ?? null,
				stars: meta.stargazers_count ?? 0,
				license: meta.license?.spdx_id ?? null,
				default_branch: meta.default_branch ?? null,
				latest_tag: latestTag,
				pushed_at: meta.pushed_at ?? null,
				fetched_at: (/* @__PURE__ */ new Date()).toISOString()
			}).id;
			const bundled = fullName === "anomalyco/blood" ? 1 : 0;
			for (const p of paths) {
				try {
					const file = await gh(token, `/repos/${fullName}/contents/${encodeURI(p)}`);
					const raw = Buffer.from(file.content, "base64").toString("utf8");
					const m = parseManifest(raw);
					upsertPkg.run({
						repo_id: repoId,
						path: p,
						dir: p.replace(/\/?package\.blood$/, ""),
						name: m.name,
						doc: m.doc,
						summary: docSummary(m.doc) || meta.description || "",
						caps: JSON.stringify(m.caps),
						test_caps: JSON.stringify(m.testCaps),
						deps: JSON.stringify(m.deps),
						test_deps: JSON.stringify(m.testDeps),
						has_ffi: m.hasFfi ? 1 : 0,
						bundled,
						raw
					});
				} catch (e) {
					log(`  ! ${fullName}/${p}: ${e.message.slice(0, 120)}`);
				}
				await sleep(120);
			}
			log(`✓ ${fullName} (${paths.length})`);
		} catch (e) {
			log(`! ${fullName}: ${e.message.slice(0, 120)}`);
		}
		await sleep(200);
	}
	rebuildFts();
	const counts = db.prepare(`SELECT (SELECT count(*) FROM repos) AS repos, (SELECT count(*) FROM packages) AS pkgs`).get();
	log(`done: ${counts.repos} repos, ${counts.pkgs} packages`);
	return counts;
}
// src/hooks.server.ts
var hours = Number(process.env.CRAWL_INTERVAL_HOURS ?? 0);
var token = process.env.GITHUB_TOKEN;
var crawling = false;
async function crawlOnce() {
	if (crawling || !token) return;
	crawling = true;
	try {
		await runCrawl(token, (m) => console.log(`[crawl] ${m}`));
	} catch (e) {
		console.error("[crawl] failed:", e.message);
	} finally {
		crawling = false;
	}
}
if (!building && hours > 0 && token) {
	setTimeout(crawlOnce, 6e4);
	setInterval(crawlOnce, hours * 36e5);
	console.log(`[crawl] scheduled every ${hours}h`);
}
export {};

//# sourceMappingURL=hooks.server.js.map