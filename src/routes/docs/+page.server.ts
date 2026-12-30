import { apiOverview } from '#lib/server/queries.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => {
	const all = apiOverview(300);
	return {
		bundled: all.filter((p) => p.bundled),
		community: all.filter((p) => !p.bundled)
	};
};
