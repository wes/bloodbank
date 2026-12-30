<script lang="ts">
	import Seo from '#lib/components/Seo.svelte';
	let { data } = $props();
	const p = $derived(data.pkg);
	const pkgPath = $derived(`${p.owner}/${p.repo}${p.dir ? '/' + p.dir : ''}`);

	const kindSummary = $derived(
		Object.entries(data.kinds)
			.sort((a, b) => b[1] - a[1])
			.map(([k, n]) => `${n} ${k}${n === 1 ? '' : 's'}`)
			.join(', ')
			.replace(/(\d+) typess/, '$1 types')
	);

	function fileAnchor(f: string): string {
		return f.replace(/[^a-zA-Z0-9]+/g, '-');
	}
	function srcUrl(f: string): string {
		return `https://github.com/${p.fullName}/blob/${p.defaultBranch}/${f}`;
	}
</script>

<Seo
	title="{p.name} API docs · bloodbank"
	description="API documentation for {p.name}, a Blood package: {kindSummary}. Extracted from the source on GitHub."
	url="https://bloodbank.sh/docs/{pkgPath}"
	image="https://bloodbank.sh/og/p/{pkgPath}"
/>

<div class="pkg-head">
	<div class="wrap">
		<div class="crumbs">
			<a href="/">bloodbank</a>
			/ <a href="/docs">docs</a>
			/ <a href="/p/{pkgPath}">{p.name}</a>
		</div>
		<h1>
			{p.name} <span class="docs-mark">API</span>
			{#if p.bundled}<span class="tag-bundled">bundled with toolchain</span>{/if}
		</h1>
		{#if p.summary}<p class="sum">{p.summary}</p>{/if}
		<div class="meta-row">
			<span><b>{data.total}</b> public items</span>
			<span>{kindSummary}</span>
			{#if p.latestTag}<span>as of <b>{p.latestTag}</b></span>{/if}
		</div>
	</div>
</div>

<div class="wrap">
	<div class="pkg-body">
		<main class="api-main">
			{#each data.files as f (f.file)}
				<h3 id={fileAnchor(f.file)} class="api-file">
					<a href={srcUrl(f.file)} target="_blank" rel="noreferrer">{f.file} ↗</a>
				</h3>
				{#each f.items as it, i (f.file + i)}
					<div class="api-item" id="{fileAnchor(f.file)}-{it.name}">
						<pre class="snippet api-sig"><span class="kind">{it.kind}</span> {it.signature.replace(
								/^pub\s+\w+\s*/,
								''
							)}</pre>
						{#if it.doc}
							<div class="api-doc">{it.doc}</div>
						{/if}
					</div>
				{/each}
			{/each}
			<p class="api-note">
				Extracted from <code>pub</code> declarations and <code>///</code> doc comments in the
				repository's Blood sources. Blood is pre-alpha; APIs change between tags.
			</p>
		</main>

		<aside>
			<div class="box">
				<h4>Package</h4>
				<div class="row"><span>index page</span><b><a href="/p/{pkgPath}">{p.name}</a></b></div>
				<div class="row">
					<span>source</span>
					<b><a href="https://github.com/{p.fullName}" target="_blank" rel="noreferrer">GitHub ↗</a></b>
				</div>
			</div>
			<div class="box">
				<h4>Files ({data.files.length})</h4>
				<ul class="deps api-toc">
					{#each data.files as f (f.file)}
						<li>
							<a href="#{fileAnchor(f.file)}">{f.file.split('/').pop()}</a>
							<span class="src">{f.items.length}</span>
						</li>
					{/each}
				</ul>
			</div>
			{#if data.siblings.length > 0}
				<div class="box">
					<h4>Also in this repo</h4>
					<ul class="deps">
						{#each data.siblings as s (s.dir)}
							<li><a href="/p/{s.owner}/{s.repo}{s.dir ? '/' + s.dir : ''}">{s.name}</a></li>
						{/each}
					</ul>
				</div>
			{/if}
		</aside>
	</div>
</div>

<style>
	.docs-mark {
		color: var(--red-hot);
		font-size: 0.55em;
		letter-spacing: 0.14em;
		vertical-align: middle;
	}
	.api-main {
		min-width: 0;
	}
	.api-file {
		margin-top: 28px;
	}
	.api-file a {
		color: var(--text-dim);
		font-weight: 500;
	}
	.api-item {
		margin: 0 0 18px;
	}
	.api-sig {
		margin: 0 0 6px;
	}
	.api-sig .kind {
		color: var(--red-hot);
	}
	.api-doc {
		font-size: 13.5px;
		color: var(--text-dim);
		white-space: pre-line;
		margin: 0 0 4px 2px;
	}
	.api-toc {
		max-height: 320px;
		overflow-y: auto;
	}
	.api-note {
		font-size: 12px;
		color: var(--text-dim);
		border-top: 1px solid var(--rule);
		padding-top: 14px;
		margin-top: 32px;
	}
</style>
