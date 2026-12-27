import { stats, topCommunity, recentlyPushed } from '#lib/server/queries.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => {
	return {
		stats: stats(),
		top: topCommunity(9),
		recent: recentlyPushed(9)
	};
};
