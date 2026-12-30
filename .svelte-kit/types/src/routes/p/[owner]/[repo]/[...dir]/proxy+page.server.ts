// @ts-nocheck
import { error } from '@sveltejs/kit';
import {
	getPackage,
	siblingPackages,
	bundledDirFor,
	dependents,
	apiCount
} from '#lib/server/queries.ts';
import type { PageServerLoad } from './$types';

export const load = ({ params }: Parameters<PageServerLoad>[0]) => {
	const dir = params.dir ?? '';
	const pkg = getPackage(params.owner, params.repo, dir);
	if (!pkg) error(404, 'Package not found');

	const depLinks: Record<string, string | null> = {};
	for (const d of pkg.depsArr) {
		if (d.source === 'bundled') {
			const bdir = bundledDirFor(d.name);
			depLinks[d.name] = bdir !== null ? `/p/anomalyco/blood${bdir ? '/' + bdir : ''}` : null;
		}
	}

	return {
		pkg: {
			owner: pkg.owner,
			repo: pkg.repo,
			fullName: pkg.full_name,
			dir: pkg.dir,
			path: pkg.path,
			name: pkg.name,
			doc: pkg.doc,
			summary: pkg.summary,
			caps: pkg.capsArr,
			testCaps: pkg.testCapsArr,
			deps: pkg.depsArr,
			testDeps: pkg.testDepsArr,
			hasFfi: !!pkg.has_ffi,
			bundled: !!pkg.bundled,
			raw: pkg.raw,
			stars: pkg.stars,
			license: pkg.license,
			defaultBranch: pkg.default_branch,
			latestTag: pkg.latest_tag,
			pushedAt: pkg.pushed_at,
			repoDescription: pkg.description
		},
		depLinks,
		apiCount: apiCount(pkg.id),
		siblings: siblingPackages(params.owner, params.repo, dir).slice(0, 8),
		usedBy: pkg.name ? dependents(pkg.name, pkg.full_name, pkg.id) : []
	};
};
