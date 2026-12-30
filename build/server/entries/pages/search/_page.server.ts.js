import { o as search } from "../../../chunks/queries.js";
// src/routes/search/+page.server.ts
var load = ({ url }) => {
	const q = url.searchParams.get("q")?.trim() ?? "";
	return {
		q,
		results: q ? search(q) : []
	};
};
export { load };

//# sourceMappingURL=_page.server.ts.js.map