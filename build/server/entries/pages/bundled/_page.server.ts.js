import { n as bundledPackages } from "../../../chunks/queries.js";
// src/routes/bundled/+page.server.ts
var load = () => {
	return { packages: bundledPackages() };
};
export { load };

//# sourceMappingURL=_page.server.ts.js.map