import { error } from '@sveltejs/kit';
import { playgroundEnabled } from '#lib/server/flags.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => {
	if (!playgroundEnabled) error(404, 'Not found');
	return {};
};
