// Public dataset: the whole index as JSON. Free to use; being the data
// source other tools build on is what makes an index canonical.
import { db } from '#lib/server/db.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = () => {
	const rows = db
		.prepare(
			`SELECT p.name, p.summary, p.dir, p.caps, p.deps, p.has_ffi, p.bundled,
			        r.full_name, r.stars, r.license, r.latest_tag, r.pushed_at
			 FROM packages p JOIN repos r ON r.id = p.repo_id
			 WHERE p.name IS NOT NULL AND r.mirror = 0
			 ORDER BY r.stars DESC, p.name`
		)
		.all() as Record<string, unknown>[];

	const packages = rows.map((r) => ({
		name: r.name,
		summary: r.summary || null,
		repo: r.full_name,
		dir: r.dir || null,
		url: `https://bloodbank.sh/p/${r.full_name}${r.dir ? '/' + r.dir : ''}`,
		spec: r.bundled
			? null
			: `github:${r.full_name}${r.latest_tag ? '@' + r.latest_tag : ''}`,
		caps: JSON.parse((r.caps as string) || '[]'),
		deps: (JSON.parse((r.deps as string) || '[]') as { name: string }[]).map((d) => d.name),
		ffi: !!r.has_ffi,
		bundled: !!r.bundled,
		stars: r.stars,
		license: r.license,
		latest_tag: r.latest_tag,
		pushed_at: r.pushed_at
	}));

	return new Response(
		JSON.stringify({ generated: new Date().toISOString(), count: packages.length, packages }),
		{
			headers: {
				'content-type': 'application/json; charset=utf-8',
				'cache-control': 'public, max-age=1800',
				'access-control-allow-origin': '*'
			}
		}
	);
};
