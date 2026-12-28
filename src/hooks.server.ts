// Scheduled recrawl: when CRAWL_INTERVAL_HOURS and GITHUB_TOKEN are set
// (production), refresh the index on a timer. The first refresh runs shortly
// after boot so a fresh deploy converges quickly.

import { runCrawl } from '#lib/server/crawl.ts';
import { building } from '$app/env';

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
