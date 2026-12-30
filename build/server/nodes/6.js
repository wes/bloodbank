import * as server from '../entries/pages/search/_page.server.ts.js';

export const index = 6;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/search/_page.svelte.js')).default;
export { server };
export const server_id = "src/routes/search/+page.server.ts";
export const imports = ["_app/immutable/nodes/6.DcRJgDQ6.js","_app/immutable/chunks/Ds9lJnta.js","_app/immutable/chunks/B94byzkG.js","_app/immutable/chunks/BWRPjlL8.js"];
export const stylesheets = [];
export const fonts = [];
