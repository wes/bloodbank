<script lang="ts">
	import PackageCard from '#lib/components/PackageCard.svelte';
	import Seo from '#lib/components/Seo.svelte';
	let { data } = $props();

	const ldJson = JSON.stringify({
		'@context': 'https://schema.org',
		'@type': 'WebSite',
		name: 'bloodbank',
		url: 'https://bloodbank.sh/',
		description: 'The unofficial package index for the Blood programming language.',
		potentialAction: {
			'@type': 'SearchAction',
			target: { '@type': 'EntryPoint', urlTemplate: 'https://bloodbank.sh/search?q={q}' },
			'query-input': 'required name=q'
		}
	});
</script>

<Seo
	title="bloodbank — the Blood package index"
	description="Search {data.stats.packages} packages for the Blood programming language: community libraries, toolchain packages, capability requirements, and install commands."
	url="https://bloodbank.sh/"
/>

<svelte:head>
	{@html `<script type="application/ld+json">${ldJson}</script>`}
</svelte:head>

<div class="hero">
	<div class="wrap">
		<h1>
			<svg viewBox="0 0 24 34" aria-hidden="true"><path
					d="M12 1 C 9.5 8 1.5 17.5 1.5 23.5 a 10.5 10 0 0 0 21 0 C 22.5 17.5 14.5 8 12 1 Z"
				/></svg>
			bloodbank
		</h1>
		<p class="sub">
			a <span class="stamp">stupidly complete</span> index of packages for a
			<span class="stamp">stupidly fast</span> language. every
			<code>package.blood</code> on github, with the <span class="stamp">capabilities</span> each
			package asks for — so you know what you're letting in.
		</p>
		<p class="note"><em>unofficial.</em> blood is early pre-alpha; everything here will change.</p>
		<form action="/search" method="get">
			<input
				type="search"
				name="q"
				placeholder="search {data.stats.packages} packages — try “http”, “ui”, “jwt”…"
				aria-label="Search packages"
			/>
		</form>
		<div class="stats">
			<span><b>{data.stats.packages}</b> packages</span>
			<span><b>{data.stats.repos}</b> community repos</span>
			<span><b>{data.stats.bundled}</b> bundled with the toolchain</span>
			{#if data.stats.bloodLines > 0}
				<span><b>{data.stats.bloodLines.toLocaleString('en-US')}</b> lines of blood</span>
			{/if}
		</div>
	</div>
</div>

<section class="band">
	<div class="wrap">
		<h2>Popular in the community</h2>
		<div class="grid">
			{#each data.top as pkg (pkg.owner + pkg.repo + pkg.dir)}
				<PackageCard {pkg} />
			{/each}
		</div>
	</div>
</section>

<section class="band">
	<div class="wrap">
		<h2>Freshly pushed</h2>
		<div class="grid">
			{#each data.recent as pkg (pkg.owner + pkg.repo + pkg.dir)}
				<PackageCard {pkg} />
			{/each}
		</div>
	</div>
</section>

<section class="band">
	<div class="wrap">
		<h2>Ships with the toolchain <a href="/bundled">see all {data.stats.bundled} →</a></h2>
	</div>
</section>
