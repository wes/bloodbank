import { renderOg } from '#lib/server/og.ts';
import { stats } from '#lib/server/queries.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = () => {
	const s = stats();
	const png = renderOg('site', {
		title: 'the blood package index',
		body: `every package.blood on github — ${s.packages} packages across ${s.repos} community repos, capabilities up front.`,
		stamps: ['STUPIDLY COMPLETE'],
		outline: ['unofficial'],
		footer: 'bloodbank.sh — search · playground · capabilities'
	});
	return new Response(new Uint8Array(png), {
		headers: {
			'content-type': 'image/png',
			'cache-control': 'public, max-age=3600'
		}
	});
};
