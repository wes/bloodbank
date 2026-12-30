import * as server from '../entries/pages/p/_owner_/_repo_/_...dir_/_page.server.ts.js';

export const index = 4;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/p/_owner_/_repo_/_...dir_/_page.svelte.js')).default;
export { server };
export const server_id = "src/routes/p/[owner]/[repo]/[...dir]/+page.server.ts";
export const imports = ["_app/immutable/nodes/4.B2eEElu4.js","_app/immutable/chunks/Ds9lJnta.js","_app/immutable/chunks/B94byzkG.js"];
export const stylesheets = [];
export const fonts = [];
