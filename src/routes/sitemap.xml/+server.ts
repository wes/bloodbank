import { db } from '#lib/server/db.ts';
import type { RequestHandler } from './$types';

const BASE = 'https://bloodbank.sh';

export const GET: RequestHandler = () => {
	const rows = db
		.prepare(
			`SELECT r.owner, r.name AS repo, p.dir, r.pushed_at,
			        EXISTS(SELECT 1 FROM api_items a WHERE a.package_id = p.id) AS has_api
			 FROM packages p JOIN repos r ON r.id = p.repo_id
			 WHERE p.name IS NOT NULL AND r.mirror = 0 ORDER BY r.stars DESC`
		)
		.all() as {
		owner: string;
		repo: string;
		dir: string;
		pushed_at: string | null;
		has_api: number;
	}[];

	const urls = [
		{ loc: `${BASE}/`, prio: '1.0' },
		{ loc: `${BASE}/bundled`, prio: '0.8' },
		{ loc: `${BASE}/docs`, prio: '0.8' },
		...rows.flatMap((r) => {
			const tail = `${r.owner}/${r.repo}${r.dir ? '/' + r.dir : ''}`;
			const lastmod = r.pushed_at ?? undefined;
			return [
				{ loc: `${BASE}/p/${tail}`, prio: '0.6', lastmod },
				...(r.has_api ? [{ loc: `${BASE}/docs/${tail}`, prio: '0.5', lastmod }] : [])
			];
		})
	];

	const xml =
		`<?xml version="1.0" encoding="UTF-8"?>\n` +
		`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
		urls
			.map(
				(u) =>
					`  <url><loc>${u.loc}</loc>` +
					(('lastmod' in u && u.lastmod) ? `<lastmod>${u.lastmod.slice(0, 10)}</lastmod>` : '') +
					`<priority>${u.prio}</priority></url>`
			)
			.join('\n') +
		`\n</urlset>\n`;

	return new Response(xml, {
		headers: { 'content-type': 'application/xml', 'cache-control': 'public, max-age=3600' }
	});
};
