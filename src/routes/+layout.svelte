<script lang="ts">
	import '@fontsource/ibm-plex-mono/400.css';
	import '@fontsource/ibm-plex-mono/500.css';
	import '@fontsource/ibm-plex-mono/600.css';
	import '@fontsource/ibm-plex-mono/700.css';
	import '@fontsource/anton/400.css';
	import '../app.css';
	import { page } from '$app/state';
	let { children } = $props();
	const isHome = $derived(page.url.pathname === '/');
</script>

{#snippet drop()}
	<svg viewBox="0 0 24 34" aria-hidden="true"><path
			d="M12 1 C 9.5 8 1.5 17.5 1.5 23.5 a 10.5 10 0 0 0 21 0 C 22.5 17.5 14.5 8 12 1 Z"
		/></svg>
{/snippet}

{#if !isHome}
	<header class="site">
		<div class="wrap">
			<a href="/" class="logo">
				{@render drop()}
				<span class="mark">bloodbank</span>
			</a>
			<nav class="main">
				<a href="/bundled">Toolchain</a>
				<a href="https://blood-lang.org" target="_blank" rel="noreferrer">blood-lang.org ↗</a>
				<a href="/playground">Playground</a>
				<a class="soon" href="/" onclick={(e) => e.preventDefault()}>Docs<small>soon</small></a>
			</nav>
			<form action="/search" method="get">
				<input
					type="search"
					name="q"
					placeholder="search packages…"
					aria-label="Search packages"
				/>
			</form>
		</div>
	</header>
{/if}

{@render children()}

<footer class="site">
	<div class="wrap">
		<span
			>bloodbank — an unofficial index of packages for the
			<a href="https://github.com/anomalyco/blood" target="_blank" rel="noreferrer">Blood</a> programming
			language.</span
		>
		<span class="spacer"></span>
		<span>blood is early pre-alpha. everything here will change.</span>
	</div>
</footer>
