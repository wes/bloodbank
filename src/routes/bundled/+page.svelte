<script lang="ts">
	import PackageCard from '#lib/components/PackageCard.svelte';
	let { data } = $props();
</script>

<svelte:head>
	<title>Toolchain packages · bloodbank</title>
</svelte:head>

<div class="results">
	<div class="wrap">
		<h1>Packages bundled with the Blood toolchain</h1>
		<p style="color: var(--text-dim); margin: -10px 0 24px; font-size: 14px;">
			These ship in <code>anomalyco/blood</code> itself — depend on them with
			<code>Dep {'{'} name: "…" {'}'}</code>, no source needed.
		</p>
		<div class="grid">
			{#each data.packages as pkg (pkg.dir)}
				<PackageCard {pkg} />
			{/each}
		</div>
	</div>
</div>
