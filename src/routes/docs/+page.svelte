<script lang="ts">
	import Seo from '#lib/components/Seo.svelte';
	let { data } = $props();
	const link = (p: { owner: string; repo: string; dir: string }) =>
		`/docs/${p.owner}/${p.repo}${p.dir ? '/' + p.dir : ''}`;
</script>

<Seo
	title="API docs · bloodbank"
	description="Auto-generated API documentation for Blood packages: public functions, structs, enums and traits with their doc comments, extracted from the sources on GitHub."
	url="https://bloodbank.sh/docs"
/>

<div class="pkg-head">
	<div class="wrap">
		<h1>API docs</h1>
		<p class="sum">
			public <code>pub</code> declarations and <code>///</code> doc comments, pulled straight from
			each package's Blood sources on github. regenerated on every crawl.
		</p>
	</div>
</div>

<div class="wrap">
	<section>
		<h2>Toolchain packages</h2>
		<ul class="docs-grid">
			{#each data.bundled as p (p.owner + p.repo + p.dir)}
				<li>
					<a href={link(p)}>{p.name}</a>
					<span class="n">{p.apiCount}</span>
					{#if p.summary}<span class="s">{p.summary.slice(0, 90)}</span>{/if}
				</li>
			{/each}
		</ul>
	</section>

	{#if data.community.length > 0}
		<section>
			<h2>Community packages</h2>
			<ul class="docs-grid">
				{#each data.community as p (p.owner + p.repo + p.dir)}
					<li>
						<a href={link(p)}>{p.name}</a>
						<span class="n">{p.apiCount}</span>
						<span class="s">{p.owner}/{p.repo}{p.summary ? ' — ' + p.summary.slice(0, 70) : ''}</span>
					</li>
				{/each}
			</ul>
		</section>
	{/if}
</div>

<style>
	.docs-grid {
		list-style: none;
		padding: 0;
		margin: 18px 0 36px;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(320px, 100%), 1fr));
		gap: 10px 24px;
	}
	.docs-grid li {
		min-width: 0;
		font-size: 13.5px;
		border-bottom: 1px solid var(--rule);
		padding: 6px 0;
	}
	.docs-grid a {
		font-weight: 600;
	}
	.docs-grid .n {
		color: var(--red-hot);
		margin-left: 8px;
		font-variant-numeric: tabular-nums;
	}
	.docs-grid .s {
		display: block;
		color: var(--text-dim);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
</style>
