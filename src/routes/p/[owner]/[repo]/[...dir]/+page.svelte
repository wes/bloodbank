<script lang="ts">
	import Seo from '#lib/components/Seo.svelte';
	let { data } = $props();
	const p = $derived(data.pkg);

	const installSnippet = $derived.by(() => {
		if (p.bundled) return `deps: [Dep { name: "${p.name}" }]`;
		const spec = `github:${p.owner}/${p.repo}${p.latestTag ? '@' + p.latestTag : ''}`;
		return p.dir ? `# monorepo package — add the repo, then depend on "${p.name}"\nblood pkg add ${spec}` : `blood pkg add ${spec}`;
	});

	const pageUrl = $derived(
		`https://bloodbank.sh/p/${p.owner}/${p.repo}${p.dir ? '/' + p.dir : ''}`
	);
	const badgePath = $derived(`/badge/${p.owner}/${p.repo}${p.dir ? '/' + p.dir : ''}.svg`);
	const badgeSnippet = $derived(
		`[![blood pkg](https://bloodbank.sh${badgePath})](${pageUrl})`
	);

	const jsonLd = $derived(
		JSON.stringify([
			{
				'@context': 'https://schema.org',
				'@type': 'SoftwareSourceCode',
				name: p.name,
				description: p.summary || undefined,
				url: pageUrl,
				codeRepository: `https://github.com/${p.fullName}`,
				programmingLanguage: { '@type': 'ComputerLanguage', name: 'Blood' },
				license: p.license ? `https://spdx.org/licenses/${p.license}` : undefined,
				version: p.latestTag ?? undefined,
				dateModified: p.pushedAt ?? undefined
			},
			{
				'@context': 'https://schema.org',
				'@type': 'BreadcrumbList',
				itemListElement: [
					{ '@type': 'ListItem', position: 1, name: 'bloodbank', item: 'https://bloodbank.sh/' },
					{ '@type': 'ListItem', position: 2, name: p.fullName, item: pageUrl },
					...(p.dir ? [{ '@type': 'ListItem', position: 3, name: p.name, item: pageUrl }] : [])
				]
			}
		])
	);

	function timeAgo(iso: string | null): string {
		if (!iso) return '—';
		const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
		if (days === 0) return 'today';
		if (days === 1) return 'yesterday';
		if (days < 30) return `${days} days ago`;
		const months = Math.floor(days / 30);
		return months === 1 ? 'a month ago' : `${months} months ago`;
	}
</script>

<Seo
	title="{p.name} · bloodbank"
	description={p.summary ||
		`${p.name}: a package for the Blood programming language by ${p.owner}.`}
	url="https://bloodbank.sh/p/{p.owner}/{p.repo}{p.dir ? '/' + p.dir : ''}"
	image="https://bloodbank.sh/og/p/{p.owner}/{p.repo}{p.dir ? '/' + p.dir : ''}"
/>

<svelte:head>
	{@html `<script type="application/ld+json">${jsonLd}</script>`}
</svelte:head>

<div class="pkg-head">
	<div class="wrap">
		<div class="crumbs">
			<a href="/">bloodbank</a>
			/ <a href="https://github.com/{p.fullName}" target="_blank" rel="noreferrer">{p.fullName}</a>
			{#if p.dir}/ {p.dir}{/if}
		</div>
		<h1>
			{p.name}
			{#if p.bundled}<span class="tag-bundled">bundled with toolchain</span>{/if}
		</h1>
		{#if p.summary}<p class="sum">{p.summary}</p>{/if}
		<div class="meta-row">
			{#if !p.bundled}
				<span>★ <b>{p.stars.toLocaleString()}</b></span>
				{#if p.latestTag}<span>latest tag <b>{p.latestTag}</b></span>{/if}
			{/if}
			<span>pushed <b>{timeAgo(p.pushedAt)}</b></span>
			{#if p.license}<span>license <b>{p.license}</b></span>{/if}
		</div>
	</div>
</div>

<div class="wrap">
	<div class="pkg-body">
		<main>
			<h3>Install</h3>
			<pre class="snippet">{installSnippet}</pre>

			{#if data.apiCount > 0}
				<p class="api-link">
					<a href="/docs/{p.owner}/{p.repo}{p.dir ? '/' + p.dir : ''}"
						>API documentation ▸ {data.apiCount} public items</a
					>
				</p>
			{/if}

			{#if p.doc}
				<h3>About</h3>
				<div class="doc-block">{p.doc}</div>
			{/if}

			{#if p.deps.length > 0}
				<h3>Dependencies ({p.deps.length})</h3>
				<ul class="deps">
					{#each p.deps as d (d.name)}
						<li>
							{#if d.source === 'bundled' && data.depLinks[d.name]}
								<a href={data.depLinks[d.name]}>{d.name}</a><span class="src">bundled</span>
							{:else}
								<span>{d.name}</span>
								<span class="src">{d.source === 'git' ? (d.git ?? 'git') : d.source}</span>
							{/if}
						</li>
					{/each}
				</ul>
			{/if}

			{#if data.siblings.length > 0}
				<h3>Also in this repo</h3>
				<ul class="deps">
					{#each data.siblings as s (s.dir)}
						<li>
							<a href="/p/{s.owner}/{s.repo}{s.dir ? '/' + s.dir : ''}">{s.name}</a>
							{#if s.summary}<span class="src">{s.summary.slice(0, 70)}</span>{/if}
						</li>
					{/each}
				</ul>
			{/if}

			<h3>Manifest</h3>
			<pre class="snippet">{p.raw.trim()}</pre>
		</main>

		<aside>
			<div class="box">
				<h4>Capabilities</h4>
				{#if p.caps.length === 0}
					<span class="cap pure">pure — no capabilities requested</span>
				{:else}
					<div class="meta" style="display:flex; gap:6px; flex-wrap:wrap;">
						{#each p.caps as c (c)}<span class="cap">{c}</span>{/each}
					</div>
				{/if}
				{#if p.testCaps.length > 0}
					<div class="row" style="margin-top:10px;">
						<span>tests also use</span>
					</div>
					<div style="display:flex; gap:6px; flex-wrap:wrap;">
						{#each p.testCaps as c (c)}<span class="cap neutral">{c}</span>{/each}
					</div>
				{/if}
				{#if p.hasFfi}
					<div class="row" style="margin-top:10px;">
						<span>links native code</span><b>ffi</b>
					</div>
				{/if}
			</div>
			{#if data.usedBy.length > 0}
				<div class="box">
					<h4>Used by {data.usedBy.length} package{data.usedBy.length === 1 ? '' : 's'}</h4>
					<ul class="deps">
						{#each data.usedBy.slice(0, 10) as d (d.owner + d.repo + d.dir)}
							<li>
								<a href="/p/{d.owner}/{d.repo}{d.dir ? '/' + d.dir : ''}">{d.name}</a>
								<span class="src">{d.bundled ? 'toolchain' : d.owner + '/' + d.repo}</span>
							</li>
						{/each}
						{#if data.usedBy.length > 10}
							<li><span class="src">…and {data.usedBy.length - 10} more</span></li>
						{/if}
					</ul>
				</div>
			{/if}
			<div class="box">
				<h4>Repository</h4>
				<div class="row"><span>source</span><b><a href="https://github.com/{p.fullName}{p.dir ? `/tree/${p.defaultBranch}/${p.dir}` : ''}" target="_blank" rel="noreferrer">GitHub ↗</a></b></div>
				{#if p.repoDescription}
					<p style="font-size:13px; color:var(--text-dim); margin:8px 0 0;">{p.repoDescription}</p>
				{/if}
			</div>
			{#if !p.bundled}
				<div class="box">
					<h4>Badge</h4>
					<img src={badgePath} alt="blood pkg badge" height="20" style="margin-bottom:8px;" />
					<pre
						class="snippet"
						style="font-size:11px; margin:0; white-space:pre-wrap; word-break:break-all;">{badgeSnippet}</pre>
				</div>
			{/if}
			{#if !p.bundled}
				<div class="box" style="border-color: rgba(229,72,77,.25);">
					<h4 style="color: var(--blood);">Pre-alpha</h4>
					<p style="font-size:12.5px; color:var(--text-dim); margin:0;">
						Blood has no backward compatibility before 1.0 — expect this package to break between
						toolchain releases.
					</p>
				</div>
			{/if}
		</aside>
	</div>
</div>
