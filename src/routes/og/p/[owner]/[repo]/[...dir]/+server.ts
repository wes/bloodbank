import { error } from '@sveltejs/kit';
import { renderOg } from '#lib/server/og.ts';
import { getPackage } from '#lib/server/queries.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ params }) => {
	const dir = (params.dir ?? '').replace(/\.png$/, '');
	const pkg = getPackage(params.owner, params.repo, dir);
	if (!pkg || !pkg.name) error(404, 'not found');

	const caps = JSON.parse(pkg.caps || '[]') as string[];
	const outline: string[] = [];
	if (caps.length === 0) outline.push('pure');
	if (pkg.has_ffi) outline.push('ffi');
	if (pkg.bundled) outline.push('bundled');
	else if (pkg.latest_tag) outline.push(pkg.latest_tag);

	const png = renderOg(`p:${params.owner}/${params.repo}/${dir}`, {
		title: pkg.name,
		subtitle: pkg.bundled ? 'ships with the blood toolchain' : `${pkg.owner}/${pkg.repo}`,
		body: pkg.summary || pkg.description || '',
		stamps: caps,
		outline,
		footer: `bloodbank.sh/p/${params.owner}/${params.repo}${dir ? '/' + dir : ''}`
	});
	return new Response(new Uint8Array(png), {
		headers: {
			'content-type': 'image/png',
			'cache-control': 'public, max-age=3600'
		}
	});
};
