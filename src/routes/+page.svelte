<script lang="ts">
	import PackageCard from '#lib/components/PackageCard.svelte';
	let { data } = $props();
</script>

<svelte:head>
	<title>bloodbank — the Blood package index</title>
	<meta
		name="description"
		content="Search and browse packages for the Blood programming language: community libraries, toolchain packages, capability requirements and install commands."
	/>
	<link rel="canonical" href="https://bloodbank.sh/" />
	<meta property="og:title" content="bloodbank — the Blood package index" />
	<meta
		property="og:description"
		content="Every package.blood on GitHub, indexed — with the capabilities each package asks for."
	/>
	<meta property="og:url" content="https://bloodbank.sh/" />
</svelte:head>

<div class="hero">
	<div class="wrap">
		<h1>The <em>Blood</em> package index</h1>
		<p class="sub">
			Every <code>package.blood</code> on GitHub, indexed — with the capabilities each package
			asks for, so you know what you're letting in.
		</p>
		<form action="/search" method="get">
			<input
				type="search"
				name="q"
				placeholder="Search {data.stats.packages} packages — try “http”, “ui”, “jwt”…"
				aria-label="Search packages"
			/>
		</form>
		<div class="stats">
			<span><b>{data.stats.packages}</b> packages</span>
			<span><b>{data.stats.repos}</b> community repos</span>
			<span><b>{data.stats.bundled}</b> bundled with the toolchain</span>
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
