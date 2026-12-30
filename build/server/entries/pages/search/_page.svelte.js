import { d as escape_html, r as ensure_array_like } from "../../../chunks/server2.js";
import { t as Seo } from "../../../chunks/Seo.js";
import { t as PackageCard } from "../../../chunks/PackageCard.js";
// src/routes/search/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		Seo($$renderer, {
			title: `${data.q ? `${data.q} — search` : "search"} · bloodbank`,
			description: "Search packages for the Blood programming language."
		});
		$$renderer.push(`<!----> <div class="results"><div class="wrap"><h1>`);
		if (data.q) $$renderer.push(`<!--[0-->${escape_html(data.results.length)} result${escape_html(data.results.length === 1 ? "" : "s")} for <em>${escape_html(data.q)}</em>`);
		else $$renderer.push(`<!--[-1-->Search`);
		$$renderer.push(`<!--]--></h1> `);
		if (data.q && data.results.length === 0) $$renderer.push(`<!--[0--><p class="empty">Nothing matched. The index refreshes periodically — a brand-new package may not be in yet.</p>`);
		else {
			$$renderer.push(`<!--[-1--><div class="grid"><!--[-->`);
			const each_array = ensure_array_like(data.results);
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let pkg = each_array[$$index];
				PackageCard($$renderer, { pkg });
			}
			$$renderer.push(`<!--]--></div>`);
		}
		$$renderer.push(`<!--]--></div></div>`);
	});
}
export { _page as default };

//# sourceMappingURL=_page.svelte.js.map