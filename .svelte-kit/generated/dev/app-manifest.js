// empty during dev
export const immutable = [];
export const prerendered = [];

export const assets = [
	{"path":"favicon.svg"},
	{"path":"llms.txt"},
	{"path":"opensearch.xml"},
	{"path":"robots.txt"}
];

export const routes = [
	{"id":"/","page":true,"endpoint":false},
	{"id":"/api/run","page":false,"endpoint":true},
	{"id":"/badge/[owner]/[repo]/[...dir]","page":false,"endpoint":true},
	{"id":"/bundled","page":true,"endpoint":false},
	{"id":"/docs","page":true,"endpoint":false},
	{"id":"/docs/[owner]/[repo]/[...dir]","page":true,"endpoint":false},
	{"id":"/feed.xml","page":false,"endpoint":true},
	{"id":"/og.png","page":false,"endpoint":true},
	{"id":"/og/p/[owner]/[repo]/[...dir]","page":false,"endpoint":true},
	{"id":"/packages.json","page":false,"endpoint":true},
	{"id":"/playground","page":true,"endpoint":false},
	{"id":"/p/[owner]/[repo]/[...dir]","page":true,"endpoint":false},
	{"id":"/search","page":true,"endpoint":false},
	{"id":"/sitemap.xml","page":false,"endpoint":true}
];