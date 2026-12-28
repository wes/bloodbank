// CLI wrapper for the crawler. Usage: npm run crawl
// Uses GITHUB_TOKEN if set, otherwise asks the local `gh` CLI for its token.

import { execFileSync } from 'node:child_process';
import { runCrawl } from '../src/lib/server/crawl.ts';

let token = process.env.GITHUB_TOKEN;
if (!token) {
	try {
		token = execFileSync('gh', ['auth', 'token'], { encoding: 'utf8' }).trim();
	} catch {
		console.error('No GITHUB_TOKEN and `gh auth token` failed. Set GITHUB_TOKEN.');
		process.exit(1);
	}
}

runCrawl(token!);
