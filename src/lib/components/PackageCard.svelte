<script lang="ts">
	import type { PackageCard } from '#lib/server/queries.ts';
	let { pkg }: { pkg: PackageCard } = $props();
	const href = $derived(`/p/${pkg.owner}/${pkg.repo}${pkg.dir ? '/' + pkg.dir : ''}`);
</script>

<a class="card" {href}>
	<div class="top">
		<span class="name">{pkg.name}</span>
		<span class="owner">{pkg.bundled ? 'toolchain' : pkg.owner + '/' + pkg.repo}</span>
		{#if !pkg.bundled}<span class="stars">★ {pkg.stars.toLocaleString()}</span>{/if}
	</div>
	<div class="summary">{pkg.summary || 'No description yet.'}</div>
	<div class="meta">
		{#if pkg.bundled}<span class="tag-bundled">bundled</span>{/if}
		{#if pkg.caps.length === 0}
			<span class="cap pure">pure</span>
		{:else}
			{#each pkg.caps.slice(0, 4) as cap (cap)}<span class="cap">{cap}</span>{/each}
			{#if pkg.caps.length > 4}<span class="cap neutral">+{pkg.caps.length - 4}</span>{/if}
		{/if}
		{#if pkg.hasFfi}<span class="cap neutral">ffi</span>{/if}
		{#if pkg.latestTag && !pkg.bundled}<span class="cap neutral">{pkg.latestTag}</span>{/if}
	</div>
</a>
