// Scheduled recrawl: when CRAWL_INTERVAL_HOURS and GITHUB_TOKEN are set
// (production), refresh the index on a timer. The first refresh runs shortly
// after boot so a fresh deploy converges quickly.

import { runCrawl } from '#lib/server/crawl.ts';
import { building } from '$app/env';
import type { Handle } from '@sveltejs/kit/hooks';

// Canonical host: 301 known aliases to bloodbank.sh so search engines see
// one copy of every page. Unknown hosts (health checks, internal) pass through.
const ALIASES = new Set(['www.bloodbank.sh', 'bloodbank.joedesigns.com']);

export const handle: Handle = async ({ event, resolve }) => {
	const host = event.request.headers.get('host')?.toLowerCase();
	if (host && ALIASES.has(host)) {
		return new Response(null, {
			status: 301,
			headers: { location: `https://bloodbank.sh${event.url.pathname}${event.url.search}` }
		});
	}
	return resolve(event);
};

const hours = Number(process.env.CRAWL_INTERVAL_HOURS ?? 0);
const token = process.env.GITHUB_TOKEN;

let crawling = false;
async function crawlOnce() {
	if (crawling || !token) return;
	crawling = true;
	try {
		await runCrawl(token, (m) => console.log(`[crawl] ${m}`));
	} catch (e) {
		console.error('[crawl] failed:', (e as Error).message);
	} finally {
		crawling = false;
	}
}

if (!building && hours > 0 && token) {
	setTimeout(crawlOnce, 60_000);
	setInterval(crawlOnce, hours * 3_600_000);
	console.log(`[crawl] scheduled every ${hours}h`);
}
