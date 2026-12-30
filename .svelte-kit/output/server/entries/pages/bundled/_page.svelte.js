import { r as ensure_array_like } from "../../../chunks/server2.js";
import { t as Seo } from "../../../chunks/Seo.js";
import { t as PackageCard } from "../../../chunks/PackageCard.js";
// src/routes/bundled/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		Seo($$renderer, {
			title: "toolchain packages · bloodbank",
			description: "Every package that ships with the Blood toolchain — http, sql, ui, grpc and friends — depend on them by bare name.",
			url: "https://bloodbank.sh/bundled"
		});
		$$renderer.push(`<!----> <div class="results"><div class="wrap"><h1>Packages bundled with the Blood toolchain</h1> <p style="color: var(--text-dim); margin: -10px 0 24px; font-size: 14px;">These ship in <code>anomalyco/blood</code> itself — depend on them with <code>Dep { name: "…" }</code>, no source needed.</p> <div class="grid"><!--[-->`);
		const each_array = ensure_array_like(data.packages);
		for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
			let pkg = each_array[$$index];
			PackageCard($$renderer, { pkg });
		}
		$$renderer.push(`<!--]--></div></div></div>`);
	});
}
export { _page as default };

//# sourceMappingURL=_page.svelte.js.map