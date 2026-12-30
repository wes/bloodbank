// @ts-nocheck
import { stats, topCommunity, recentlyPushed } from '#lib/server/queries.ts';
import type { PageServerLoad } from './$types';

export const load = () => {
	return {
		stats: stats(),
		top: topCommunity(9),
		recent: recentlyPushed(9)
	};
};
;null as any as PageServerLoad;