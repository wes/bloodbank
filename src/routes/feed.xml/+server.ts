// RSS feed of recently pushed packages: subscribable, and aggregators that
// syndicate it link back.
import { recentlyPushed } from '#lib/server/queries.ts';
import type { RequestHandler } from './$types';

const BASE = 'https://bloodbank.sh';

function esc(s: string): string {
	return s
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;');
}

export const GET: RequestHandler = () => {
	const items = recentlyPushed(50)
		.map((p) => {
			const url = `${BASE}/p/${p.owner}/${p.repo}${p.dir ? '/' + p.dir : ''}`;
			const date = p.pushedAt ? new Date(p.pushedAt).toUTCString() : '';
			return `  <item>
    <title>${esc(p.name)}${p.latestTag ? ' ' + esc(p.latestTag) : ''} — ${esc(p.owner)}/${esc(p.repo)}</title>
    <link>${url}</link>
    <guid isPermaLink="true">${url}</guid>
    ${date ? `<pubDate>${date}</pubDate>` : ''}
    <description>${esc(p.summary || `A package for the Blood programming language. Capabilities: ${p.caps.join(', ') || 'none (pure)'}.`)}</description>
  </item>`;
		})
		.join('\n');

	const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>bloodbank — new &amp; updated Blood packages</title>
  <link>${BASE}/</link>
  <atom:link href="${BASE}/feed.xml" rel="self" type="application/rss+xml"/>
  <description>Recently pushed packages for the Blood programming language, from the bloodbank index.</description>
  <language>en</language>
${items}
</channel>
</rss>
`;

	return new Response(xml, {
		headers: {
			'content-type': 'application/rss+xml; charset=utf-8',
			'cache-control': 'public, max-age=1800'
		}
	});
};
