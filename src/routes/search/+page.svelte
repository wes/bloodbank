<script lang="ts">
	import Seo from '#lib/components/Seo.svelte';
	import PackageCard from '#lib/components/PackageCard.svelte';
	let { data } = $props();
</script>

<Seo
	title="{data.q ? `${data.q} — search` : 'search'} · bloodbank"
	description="Search packages for the Blood programming language."
/>

<div class="results">
	<div class="wrap">
		<h1>
			{#if data.q}
				{data.results.length} result{data.results.length === 1 ? '' : 's'} for <em>{data.q}</em>
			{:else}
				Search
			{/if}
		</h1>
		{#if data.q && data.results.length === 0}
			<p class="empty">
				Nothing matched. The index refreshes periodically — a brand-new package may not be in yet.
			</p>
		{:else}
			<div class="grid">
				{#each data.results as pkg (pkg.owner + pkg.repo + pkg.dir)}
					<PackageCard {pkg} />
				{/each}
			</div>
		{/if}
	</div>
</div>
