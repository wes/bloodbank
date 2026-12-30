import "../../chunks/server2.js";
// src/routes/+layout.svelte
function drop($$renderer) {
	$$renderer.push(`<svg viewBox="0 0 24 34" aria-hidden="true"><path d="M12 1 C 9.5 8 1.5 17.5 1.5 23.5 a 10.5 10 0 0 0 21 0 C 22.5 17.5 14.5 8 12 1 Z"></path></svg>`);
}
function _layout($$renderer, $$props) {
	let { children } = $$props;
	$$renderer.push(`<header class="site"><div class="wrap"><a href="/" class="logo">`);
	drop($$renderer);
	$$renderer.push(`<!----> <span class="mark">bloodbank</span></a> <nav class="main"><a href="/bundled">Toolchain</a> <a href="https://blood-lang.org" target="_blank" rel="noreferrer">blood-lang.org ↗</a> <a href="/playground">Playground</a> <a class="soon" href="/">Docs<small>soon</small></a></nav> <form action="/search" method="get"><input type="search" name="q" placeholder="search packages…" aria-label="Search packages"/></form></div></header> `);
	children($$renderer);
	$$renderer.push(`<!----> <footer class="site"><div class="wrap"><span>bloodbank — an unofficial index of packages for the <a href="https://github.com/anomalyco/blood" target="_blank" rel="noreferrer">Blood</a> programming
			language.</span> <span class="spacer"></span> <span>blood is early pre-alpha. everything here will change.</span></div></footer>`);
}
export { _layout as default };

//# sourceMappingURL=_layout.svelte.js.map