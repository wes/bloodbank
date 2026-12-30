import * as server from '../entries/pages/_page.server.ts.js';

export const index = 2;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/_page.svelte.js')).default;
export { server };
export const server_id = "src/routes/+page.server.ts";
export const imports = ["_app/immutable/nodes/2.bqVjx3OT.js","_app/immutable/chunks/Ds9lJnta.js","_app/immutable/chunks/BWRPjlL8.js","_app/immutable/chunks/B94byzkG.js"];
export const stylesheets = [];
export const fonts = [];
