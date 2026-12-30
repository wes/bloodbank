// @ts-nocheck
import { search } from '#lib/server/queries.ts';
import type { PageServerLoad } from './$types';

export const load = ({ url }: Parameters<PageServerLoad>[0]) => {
	const q = url.searchParams.get('q')?.trim() ?? '';
	return { q, results: q ? search(q) : [] };
};
