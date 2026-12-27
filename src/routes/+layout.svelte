<script lang="ts">
	import '../app.css';
	let { children } = $props();
</script>

<header class="site">
	<div class="wrap">
		<a href="/" class="logo"><span class="drop">🩸</span> bloodbank</a>
		<nav class="main">
			<a href="/bundled">Toolchain packages</a>
			<a href="https://blood-lang.org" target="_blank" rel="noreferrer">blood-lang.org ↗</a>
			<a class="soon" href="/" onclick={(e) => e.preventDefault()}>Playground<small>soon</small></a>
			<a class="soon" href="/" onclick={(e) => e.preventDefault()}>Docs<small>soon</small></a>
		</nav>
		<form action="/search" method="get">
			<input type="search" name="q" placeholder="Search packages…" aria-label="Search packages" />
		</form>
	</div>
</header>

{@render children()}

<footer class="site">
	<div class="wrap">
		<span>bloodbank — an unofficial index of packages for the <a href="https://github.com/anomalyco/blood" target="_blank" rel="noreferrer">Blood</a> programming language.</span>
		<span class="spacer"></span>
		<span>Blood is early pre-alpha; everything here will change.</span>
	</div>
</footer>
