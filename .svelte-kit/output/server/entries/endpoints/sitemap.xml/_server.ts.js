import { t as db } from "../../../chunks/db.js";
// src/routes/sitemap.xml/+server.ts
var BASE = "https://bloodbank.sh";
var GET = () => {
	const rows = db.prepare(`SELECT r.owner, r.name AS repo, p.dir, r.pushed_at
			 FROM packages p JOIN repos r ON r.id = p.repo_id
			 WHERE p.name IS NOT NULL ORDER BY r.stars DESC`).all();
	const xml = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n" + [
		{
			loc: `${BASE}/`,
			prio: "1.0"
		},
		{
			loc: `${BASE}/bundled`,
			prio: "0.8"
		},
		{
			loc: `${BASE}/playground`,
			prio: "0.8"
		},
		...rows.map((r) => ({
			loc: `${BASE}/p/${r.owner}/${r.repo}${r.dir ? "/" + r.dir : ""}`,
			prio: "0.6",
			lastmod: r.pushed_at ?? void 0
		}))
	].map((u) => `  <url><loc>${u.loc}</loc>` + ("lastmod" in u && u.lastmod ? `<lastmod>${u.lastmod.slice(0, 10)}</lastmod>` : "") + `<priority>${u.prio}</priority></url>`).join("\n") + `\n</urlset>\n`;
	return new Response(xml, { headers: {
		"content-type": "application/xml",
		"cache-control": "public, max-age=3600"
	} });
};
export { GET };

//# sourceMappingURL=_server.ts.js.map