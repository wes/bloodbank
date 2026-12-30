import { d as escape_html, i as head, l as attr } from "./server2.js";
// src/lib/components/Seo.svelte
function Seo($$renderer, $$props) {
	let { title, description, url = void 0, image = "https://bloodbank.sh/og.png" } = $$props;
	head("gsrl61", $$renderer, ($$renderer) => {
		$$renderer.push(`<meta name="description"${attr("content", description)}/> `);
		if (url) $$renderer.push(`<!--[0--><link rel="canonical"${attr("href", url)}/>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <meta property="og:type" content="website"/> <meta property="og:site_name" content="bloodbank"/> <meta property="og:title"${attr("content", title)}/> <meta property="og:description"${attr("content", description)}/> `);
		if (url) $$renderer.push(`<!--[0--><meta property="og:url"${attr("content", url)}/>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <meta property="og:image"${attr("content", image)}/> <meta property="og:image:width" content="1200"/> <meta property="og:image:height" content="630"/> <meta name="twitter:card" content="summary_large_image"/> <meta name="twitter:title"${attr("content", title)}/> <meta name="twitter:description"${attr("content", description)}/> <meta name="twitter:image"${attr("content", image)}/>`);
		$$renderer.title(($$renderer) => {
			$$renderer.push(`<title>${escape_html(title)}</title>`);
		});
	});
}
export { Seo as t };

//# sourceMappingURL=Seo.js.map