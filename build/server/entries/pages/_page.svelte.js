import { d as escape_html, i as head, l as attr, o as stringify, r as ensure_array_like, s as html } from "../../chunks/server2.js";
import { t as PackageCard } from "../../chunks/PackageCard.js";
import { t as Seo } from "../../chunks/Seo.js";
// src/routes/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		const ldJson = JSON.stringify({
			"@context": "https://schema.org",
			"@type": "WebSite",
			name: "bloodbank",
			url: "https://bloodbank.sh/",
			description: "The unofficial package index for the Blood programming language.",
			potentialAction: {
				"@type": "SearchAction",
				target: {
					"@type": "EntryPoint",
					urlTemplate: "https://bloodbank.sh/search?q={q}"
				},
				"query-input": "required name=q"
			}
		});
		head("1uha8ag", $$renderer, ($$renderer) => {
			$$renderer.push(`${html(`<script type="application/ld+json">${ldJson}<\/script>`)}`);
		});
		Seo($$renderer, {
			title: "bloodbank — the Blood package index",
			description: `Search ${stringify(data.stats.packages)} packages for the Blood programming language: community libraries, toolchain packages, capability requirements, install commands, and a playground.`,
			url: "https://bloodbank.sh/"
		});
		$$renderer.push(`<!----> <div class="hero"><div class="wrap"><h1><svg viewBox="0 0 24 34" aria-hidden="true"><path d="M12 1 C 9.5 8 1.5 17.5 1.5 23.5 a 10.5 10 0 0 0 21 0 C 22.5 17.5 14.5 8 12 1 Z"></path></svg> bloodbank</h1> <p class="sub">a <span class="stamp">stupidly complete</span> index of packages for a <span class="stamp">stupidly fast</span> language. every <code>package.blood</code> on github, with the <span class="stamp">capabilities</span> each
			package asks for — so you know what you're letting in.</p> <p class="note"><em>unofficial.</em> blood is early pre-alpha; everything here will change.</p> <form action="/search" method="get"><input type="search" name="q"${attr("placeholder", `search ${stringify(data.stats.packages)} packages — try “http”, “ui”, “jwt”…`)} aria-label="Search packages"/></form> <div class="stats"><span><b>${escape_html(data.stats.packages)}</b> packages</span> <span><b>${escape_html(data.stats.repos)}</b> community repos</span> <span><b>${escape_html(data.stats.bundled)}</b> bundled with the toolchain</span></div></div></div> <section class="band"><div class="wrap"><h2>Popular in the community</h2> <div class="grid"><!--[-->`);
		const each_array = ensure_array_like(data.top);
		for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
			let pkg = each_array[$$index];
			PackageCard($$renderer, { pkg });
		}
		$$renderer.push(`<!--]--></div></div></section> <section class="band"><div class="wrap"><h2>Freshly pushed</h2> <div class="grid"><!--[-->`);
		const each_array_1 = ensure_array_like(data.recent);
		for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
			let pkg = each_array_1[$$index_1];
			PackageCard($$renderer, { pkg });
		}
		$$renderer.push(`<!--]--></div></div></section> <section class="band"><div class="wrap"><h2>Ships with the toolchain <a href="/bundled">see all ${escape_html(data.stats.bundled)} →</a></h2></div></section>`);
	});
}
export { _page as default };

//# sourceMappingURL=_page.svelte.js.map