import { t as renderOg } from "../../../chunks/og.js";
import { c as stats } from "../../../chunks/queries.js";
// src/routes/og.png/+server.ts
var GET = () => {
	const s = stats();
	const png = renderOg("site", {
		title: "the blood package index",
		body: `every package.blood on github — ${s.packages} packages across ${s.repos} community repos, capabilities up front.`,
		stamps: ["STUPIDLY COMPLETE"],
		outline: ["unofficial"],
		footer: "bloodbank.sh — search · playground · capabilities"
	});
	return new Response(new Uint8Array(png), { headers: {
		"content-type": "image/png",
		"cache-control": "public, max-age=3600"
	} });
};
export { GET };

//# sourceMappingURL=_server.ts.js.map