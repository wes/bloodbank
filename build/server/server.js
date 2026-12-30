import { create_server } from './index.js';
const manifest = (() => {
function __memo(fn) {
	let value;
	return () => value ??= (value = fn());
}

return {
	app_dir: "_app",
	app_path: "_app",
	assets: new Set(["favicon.svg","robots.txt"]),
	mime_types: {".svg":"image/svg+xml",".txt":"text/plain"},
	client: {start:"_app/immutable/entry/start.DoHGf3gb.js",app:"_app/immutable/entry/app.B7p91ZQz.js",imports:["_app/immutable/entry/start.DoHGf3gb.js","_app/immutable/entry/payload.DSmR2FwN.js","_app/immutable/chunks/Tajvzt7p.js","_app/immutable/chunks/CJBpTHh3.js","_app/immutable/chunks/Ds9lJnta.js","_app/immutable/chunks/DWlauhZq.js","_app/immutable/entry/app.B7p91ZQz.js"],stylesheets:[],fonts:[],uses_env_dynamic_public:false},
	
	nodes: [
		__memo(() => import('./nodes/0.js')),
		__memo(() => import('./nodes/1.js')),
		__memo(() => import('./nodes/2.js')),
		__memo(() => import('./nodes/3.js')),
		__memo(() => import('./nodes/4.js')),
		__memo(() => import('./nodes/5.js')),
		__memo(() => import('./nodes/6.js'))
	],
	remotes: {
		
	},
	routes: [
		{
			id: "/",
			pattern: /^\/$/,
			params: [],
			page: { layouts: [0,], errors: [1,], leaf: 2 },
			endpoint: null
		},
		{
			id: "/api/run",
			pattern: /^\/api\/run\/?$/,
			params: [],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/api/run/_server.ts.js'))
		},
		{
			id: "/bundled",
			pattern: /^\/bundled\/?$/,
			params: [],
			page: { layouts: [0,], errors: [1,], leaf: 3 },
			endpoint: null
		},
		{
			id: "/og.png",
			pattern: /^\/og\.png\/?$/,
			params: [],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/og.png/_server.ts.js'))
		},
		{
			id: "/og/p/[owner]/[repo]/[...dir]",
			pattern: /^\/og\/p\/([^/]+?)\/([^/]+?)(?:\/([^]*))?\/?$/,
			params: [{"name":"owner","optional":false,"rest":false,"chained":false},{"name":"repo","optional":false,"rest":false,"chained":false},{"name":"dir","optional":false,"rest":true,"chained":true}],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/og/p/_owner_/_repo_/_...dir_/_server.ts.js'))
		},
		{
			id: "/playground",
			pattern: /^\/playground\/?$/,
			params: [],
			page: { layouts: [0,], errors: [1,], leaf: 5 },
			endpoint: null
		},
		{
			id: "/p/[owner]/[repo]/[...dir]",
			pattern: /^\/p\/([^/]+?)\/([^/]+?)(?:\/([^]*))?\/?$/,
			params: [{"name":"owner","optional":false,"rest":false,"chained":false},{"name":"repo","optional":false,"rest":false,"chained":false},{"name":"dir","optional":false,"rest":true,"chained":true}],
			page: { layouts: [0,], errors: [1,], leaf: 4 },
			endpoint: null
		},
		{
			id: "/search",
			pattern: /^\/search\/?$/,
			params: [],
			page: { layouts: [0,], errors: [1,], leaf: 6 },
			endpoint: null
		},
		{
			id: "/sitemap.xml",
			pattern: /^\/sitemap\.xml\/?$/,
			params: [],
			page: null,
			endpoint: __memo(() => import('./entries/endpoints/sitemap.xml/_server.ts.js'))
		}
	],
	prerendered_routes: new Set([]),
	matchers: async () => {
		return {};
	},
	server_assets: {}
}
})();
export const server = create_server(manifest);