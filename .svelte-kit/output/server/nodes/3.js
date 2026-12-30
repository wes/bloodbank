import * as server from '../entries/pages/bundled/_page.server.ts.js';

export const index = 3;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/bundled/_page.svelte.js')).default;
export { server };
export const server_id = "src/routes/bundled/+page.server.ts";
export const imports = ["_app/immutable/nodes/3.Bi8wjC8U.js","_app/immutable/chunks/Ds9lJnta.js","_app/immutable/chunks/B94byzkG.js","_app/immutable/chunks/BWRPjlL8.js"];
export const stylesheets = [];
export const fonts = [];
