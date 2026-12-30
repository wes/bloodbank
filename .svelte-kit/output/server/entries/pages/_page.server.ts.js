import { a as recentlyPushed, c as stats, l as topCommunity } from "../../chunks/queries.js";
// src/routes/+page.server.ts
var load = () => {
	return {
		stats: stats(),
		top: topCommunity(9),
		recent: recentlyPushed(9)
	};
};
export { load };

//# sourceMappingURL=_page.server.ts.js.map