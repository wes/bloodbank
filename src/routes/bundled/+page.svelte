<script lang="ts">
	import Seo from '#lib/components/Seo.svelte';
	import PackageCard from '#lib/components/PackageCard.svelte';
	let { data } = $props();
</script>

<Seo
	title="toolchain packages · bloodbank"
	description="Every package that ships with the Blood toolchain — http, sql, ui, grpc and friends — depend on them by bare name."
	url="https://bloodbank.sh/bundled"
/>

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
