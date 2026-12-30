import { d as escape_html, l as attr, n as derived, r as ensure_array_like } from "./server2.js";
// src/lib/components/PackageCard.svelte
function PackageCard($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { pkg } = $$props;
		const href = derived(() => `/p/${pkg.owner}/${pkg.repo}${pkg.dir ? "/" + pkg.dir : ""}`);
		$$renderer.push(`<a class="card"${attr("href", href())}><div class="top"><span class="name">${escape_html(pkg.name)}</span> <span class="owner">${escape_html(pkg.bundled ? "toolchain" : pkg.owner + "/" + pkg.repo)}</span> `);
		if (!pkg.bundled) $$renderer.push(`<!--[0--><span class="stars">★ ${escape_html(pkg.stars.toLocaleString())}</span>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div> <div class="summary">${escape_html(pkg.summary || "No description yet.")}</div> <div class="meta">`);
		if (pkg.bundled) $$renderer.push(`<!--[0--><span class="tag-bundled">bundled</span>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (pkg.caps.length === 0) $$renderer.push(`<!--[0--><span class="cap pure">pure</span>`);
		else {
			$$renderer.push(`<!--[-1--><!--[-->`);
			const each_array = ensure_array_like(pkg.caps.slice(0, 4));
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let cap = each_array[$$index];
				$$renderer.push(`<span class="cap">${escape_html(cap)}</span>`);
			}
			$$renderer.push(`<!--]--> `);
			if (pkg.caps.length > 4) $$renderer.push(`<!--[0--><span class="cap neutral">+${escape_html(pkg.caps.length - 4)}</span>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]-->`);
		}
		$$renderer.push(`<!--]--> `);
		if (pkg.hasFfi) $$renderer.push(`<!--[0--><span class="cap neutral">ffi</span>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (pkg.latestTag && !pkg.bundled) $$renderer.push(`<!--[0--><span class="cap neutral">${escape_html(pkg.latestTag)}</span>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div></a>`);
	});
}
export { PackageCard as t };

//# sourceMappingURL=PackageCard.js.map