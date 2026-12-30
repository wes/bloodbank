// README badge: shields-style SVG, e.g.
//   /badge/anomalyco/blood/pkg/http.svg  →  [ blood pkg | v0.0.25 ]
// Every README that embeds one links back to its bloodbank page.
import { error } from '@sveltejs/kit';
import { getPackage } from '#lib/server/queries.ts';
import type { RequestHandler } from './$types';

const CHAR_W = 6.3; // Verdana 11px approximation, same trick shields.io uses

function esc(s: string): string {
	return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export const GET: RequestHandler = ({ params, setHeaders }) => {
	// Root packages: /badge/o/r.svg puts the extension on the repo param.
	const repo = params.dir ? params.repo : params.repo.replace(/\.svg$/, '');
	const dir = (params.dir ?? '').replace(/\.svg$/, '').replace(/\/$/, '');
	const pkg = getPackage(params.owner, repo, dir);
	if (!pkg) error(404, 'no such package');

	const label = 'blood pkg';
	const value = pkg.bundled ? 'bundled' : (pkg.latest_tag ?? 'indexed');
	const lw = Math.round(label.length * CHAR_W + 12);
	const vw = Math.round(value.length * CHAR_W + 12);
	const w = lw + vw;

	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="20" role="img" aria-label="${esc(label)}: ${esc(value)}">
<title>${esc(label)}: ${esc(value)}</title>
<clipPath id="r"><rect width="${w}" height="20" rx="3" fill="#fff"/></clipPath>
<g clip-path="url(#r)">
<rect width="${lw}" height="20" fill="#1a1a1a"/>
<rect x="${lw}" width="${vw}" height="20" fill="#dc1f3a"/>
</g>
<g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="11">
<text x="${lw / 2}" y="14" fill="#fff3ec">${esc(label)}</text>
<text x="${lw + vw / 2}" y="14" font-weight="bold">${esc(value)}</text>
</g>
</svg>`;

	setHeaders({
		'content-type': 'image/svg+xml',
		'cache-control': 'public, max-age=3600'
	});
	return new Response(svg);
};
