import { bundledPackages } from '#lib/server/queries.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => {
	return { packages: bundledPackages() };
};
