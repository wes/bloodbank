import { json } from '@sveltejs/kit';
import { runBlood, MAX_SOURCE } from '#lib/server/run.ts';
import { playgroundEnabled } from '#lib/server/flags.ts';
import type { RequestHandler } from './$types';

// Per-IP sliding-window rate limit.
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 12;
const hits = new Map<string, number[]>();

function limited(ip: string): boolean {
	const now = Date.now();
	const list = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
	if (list.length >= MAX_PER_WINDOW) {
		hits.set(ip, list);
		return true;
	}
	list.push(now);
	hits.set(ip, list);
	if (hits.size > 10_000) hits.clear(); // crude memory guard
	return false;
}

export const POST: RequestHandler = async ({ request, getClientAddress }) => {
	if (!playgroundEnabled) return json({ error: 'not found' }, { status: 404 });
	let body: { code?: string };
	try {
		body = await request.json();
	} catch {
		return json({ error: 'bad request' }, { status: 400 });
	}
	const code = body.code ?? '';
	if (typeof code !== 'string' || code.length === 0) {
		return json({ error: 'no code' }, { status: 400 });
	}
	if (code.length > MAX_SOURCE) {
		return json({ error: `source too large (max ${MAX_SOURCE / 1024} KB)` }, { status: 413 });
	}
	if (limited(getClientAddress())) {
		return json({ error: 'rate limited — slow down a little' }, { status: 429 });
	}

	const result = await runBlood(code);
	if (result === 'busy') {
		return json({ error: 'playground is busy — try again in a moment' }, { status: 503 });
	}
	return json(result);
};
