// OG image rendering: SVG template → PNG via resvg, with vendored OFL fonts
// (og-fonts/). Cached in memory by key.

import { Resvg } from '@resvg/resvg-js';
import { existsSync } from 'node:fs';
import path from 'node:path';

const W = 1200;
const H = 630;

const FONT_DIR = ['og-fonts', '/app/og-fonts'].find((d) => existsSync(d)) ?? 'og-fonts';
const fontFiles = ['Anton-Regular.ttf', 'IBMPlexMono-Regular.ttf', 'IBMPlexMono-SemiBold.ttf'].map(
	(f) => path.join(FONT_DIR, f)
);

const cache = new Map<string, Buffer>();
const MAX_CACHE = 500;

function esc(s: string): string {
	return s
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;');
}

/** Greedy-wrap text to lines that fit maxChars (mono font ⇒ char count works). */
function wrap(text: string, maxChars: number, maxLines: number): string[] {
	const words = text.split(/\s+/).filter(Boolean);
	const lines: string[] = [];
	let cur = '';
	for (const w of words) {
		if ((cur + ' ' + w).trim().length <= maxChars) {
			cur = (cur + ' ' + w).trim();
		} else {
			if (cur) lines.push(cur);
			cur = w.length > maxChars ? w.slice(0, maxChars - 1) + '…' : w;
			if (lines.length === maxLines - 1) break;
		}
	}
	if (cur && lines.length < maxLines) lines.push(cur);
	if (words.join(' ').length > lines.join(' ').length && lines.length === maxLines) {
		lines[maxLines - 1] = lines[maxLines - 1].replace(/…?$/, '…');
	}
	return lines;
}

const DROP = `M12 1 C 9.5 8 1.5 17.5 1.5 23.5 a 10.5 10 0 0 0 21 0 C 22.5 17.5 14.5 8 12 1 Z`;

interface OgSpec {
	title: string; // big line (package name or wordmark line)
	subtitle?: string; // owner/repo
	body?: string; // summary
	stamps?: string[]; // red stamp chips (caps)
	outline?: string[]; // outlined chips (pure, version…)
	footer?: string;
}

function svgFor(spec: OgSpec): string {
	const stamps = (spec.stamps ?? []).slice(0, 6);
	const outline = (spec.outline ?? []).slice(0, 3);
	const bodyLines = spec.body ? wrap(spec.body, 56, 3) : [];

	// chip row geometry (mono: ~15.6px per char at 26px font)
	let x = 96;
	const chipY = 470;
	const chips: string[] = [];
	const push = (label: string, kind: 'stamp' | 'outline') => {
		const w = Math.round(label.length * 15.6) + 36;
		if (x + w > W - 96) return;
		if (kind === 'stamp') {
			chips.push(
				`<rect x="${x}" y="${chipY}" width="${w}" height="46" fill="#dc1f3a" rx="2"/>` +
					`<text x="${x + w / 2}" y="${chipY + 32}" font-family="IBM Plex Mono SemiBold" font-size="26" fill="#fff3ec" text-anchor="middle">${esc(label)}</text>`
			);
		} else {
			chips.push(
				`<rect x="${x + 1}" y="${chipY + 1}" width="${w - 2}" height="44" fill="none" stroke="#3a3a3a" stroke-width="2" rx="2"/>` +
					`<text x="${x + w / 2}" y="${chipY + 32}" font-family="IBM Plex Mono" font-size="26" fill="#999" text-anchor="middle">${esc(label)}</text>`
			);
		}
		x += w + 14;
	};
	for (const s of stamps) push(s, 'stamp');
	for (const o of outline) push(o, 'outline');

	const titleSize = spec.title.length > 22 ? 72 : 96;

	return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
	<rect width="${W}" height="${H}" fill="#0a0a0a"/>
	<rect x="0" y="0" width="${W}" height="6" fill="#dc1f3a"/>
	<g transform="translate(96, 84) scale(2.2)">
		<path d="${DROP}" fill="#dc1f3a"/>
	</g>
	<text x="166" y="146" font-family="Anton" font-size="56" fill="#dc1f3a" letter-spacing="1">BLOODBANK</text>
	${spec.subtitle ? `<text x="96" y="235" font-family="IBM Plex Mono" font-size="28" fill="#666">${esc(spec.subtitle)}</text>` : ''}
	<text x="92" y="${spec.subtitle ? 330 : 320}" font-family="Anton" font-size="${titleSize}" fill="#fff3ec" letter-spacing="1">${esc(spec.title.toUpperCase())}</text>
	${bodyLines
		.map(
			(l, i) =>
				`<text x="96" y="${382 + i * 38}" font-family="IBM Plex Mono" font-size="26" fill="#999">${esc(l)}</text>`
		)
		.join('\n\t')}
	${chips.join('\n\t')}
	<line x1="96" y1="556" x2="${W - 96}" y2="556" stroke="#262626" stroke-width="2"/>
	<text x="96" y="596" font-family="IBM Plex Mono" font-size="22" fill="#666">${esc(spec.footer ?? 'bloodbank.sh — the unofficial Blood package index')}</text>
</svg>`;
}

export function renderOg(key: string, spec: OgSpec): Buffer {
	const hit = cache.get(key);
	if (hit) return hit;
	const svg = svgFor(spec);
	const resvg = new Resvg(svg, {
		fitTo: { mode: 'width', value: W },
		font: {
			fontFiles,
			loadSystemFonts: false
		},
		background: '#0a0a0a'
	});
	const png = Buffer.from(resvg.render().asPng());
	if (cache.size >= MAX_CACHE) cache.clear();
	cache.set(key, png);
	return png;
}
