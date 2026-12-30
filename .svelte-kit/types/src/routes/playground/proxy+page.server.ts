// @ts-nocheck
import { error } from '@sveltejs/kit';
import { playgroundEnabled } from '#lib/server/flags.ts';
import type { PageServerLoad } from './$types';

export const load = () => {
	if (!playgroundEnabled) error(404, 'Not found');
	return {};
};
;null as any as PageServerLoad;