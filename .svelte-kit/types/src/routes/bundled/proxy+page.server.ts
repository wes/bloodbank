// @ts-nocheck
import { bundledPackages } from '#lib/server/queries.ts';
import type { PageServerLoad } from './$types';

export const load = () => {
	return { packages: bundledPackages() };
};
;null as any as PageServerLoad;