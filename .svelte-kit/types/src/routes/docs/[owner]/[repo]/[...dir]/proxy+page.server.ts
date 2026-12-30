// @ts-nocheck
import { error } from '@sveltejs/kit';
import { getPackage, apiItems, siblingPackages } from '#lib/server/queries.ts';
import type { PageServerLoad } from './$types';

export const load = ({ params }: Parameters<PageServerLoad>[0]) => {
	const dir = params.dir?.replace(/\/$/, '') ?? '';
	const pkg = getPackage(params.owner, params.repo, dir);
	if (!pkg) error(404, 'package not found');
	const items = apiItems(pkg.id);
	if (items.length === 0) error(404, 'no API documentation for this package');

	// Group by source file, in path order.
	const files: { file: string; items: typeof items }[] = [];
	for (const it of items) {
		const last = files[files.length - 1];
		if (last && last.file === it.file) last.items.push(it);
		else files.push({ file: it.file, items: [it] });
	}

	const kinds: Record<string, number> = {};
	for (const it of items) kinds[it.kind] = (kinds[it.kind] ?? 0) + 1;

	return {
		pkg: {
			name: pkg.name,
			owner: pkg.owner,
			repo: pkg.repo,
			fullName: pkg.full_name,
			dir: pkg.dir,
			summary: pkg.summary,
			bundled: !!pkg.bundled,
			defaultBranch: pkg.default_branch ?? 'main',
			latestTag: pkg.latest_tag
		},
		files,
		kinds,
		total: items.length,
		siblings: siblingPackages(params.owner, params.repo, dir).slice(0, 12)
	};
};
