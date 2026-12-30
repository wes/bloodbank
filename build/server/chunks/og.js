import { Resvg } from "@resvg/resvg-js";
import { existsSync } from "node:fs";
import path from "node:path";
// src/lib/server/og.ts
var W = 1200;
var H = 630;
var FONT_DIR = ["og-fonts", "/app/og-fonts"].find((d) => existsSync(d)) ?? "og-fonts";
var fontFiles = [
	"Anton-Regular.ttf",
	"IBMPlexMono-Regular.ttf",
	"IBMPlexMono-SemiBold.ttf"
].map((f) => path.join(FONT_DIR, f));
var cache = /* @__PURE__ */ new Map();
var MAX_CACHE = 500;
function esc(s) {
	return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
/** Greedy-wrap text to lines that fit maxChars (mono font ⇒ char count works). */
function wrap(text, maxChars, maxLines) {
	const words = text.split(/\s+/).filter(Boolean);
	const lines = [];
	let cur = "";
	for (const w of words) if ((cur + " " + w).trim().length <= maxChars) cur = (cur + " " + w).trim();
	else {
		if (cur) lines.push(cur);
		cur = w.length > maxChars ? w.slice(0, maxChars - 1) + "…" : w;
		if (lines.length === maxLines - 1) break;
	}
	if (cur && lines.length < maxLines) lines.push(cur);
	if (words.join(" ").length > lines.join(" ").length && lines.length === maxLines) lines[maxLines - 1] = lines[maxLines - 1].replace(/…?$/, "…");
	return lines;
}
var DROP = `M12 1 C 9.5 8 1.5 17.5 1.5 23.5 a 10.5 10 0 0 0 21 0 C 22.5 17.5 14.5 8 12 1 Z`;
function svgFor(spec) {
	const stamps = (spec.stamps ?? []).slice(0, 6);
	const outline = (spec.outline ?? []).slice(0, 3);
	const bodyLines = spec.body ? wrap(spec.body, 56, 3) : [];
	let x = 96;
	const chipY = 470;
	const chips = [];
	const push = (label, kind) => {
		const w = Math.round(label.length * 15.6) + 36;
		if (x + w > 1104) return;
		if (kind === "stamp") chips.push(`<rect x="${x}" y="${chipY}" width="${w}" height="46" fill="#dc1f3a" rx="2"/><text x="${x + w / 2}" y="502" font-family="IBM Plex Mono SemiBold" font-size="26" fill="#fff3ec" text-anchor="middle">${esc(label)}</text>`);
		else chips.push(`<rect x="${x + 1}" y="471" width="${w - 2}" height="44" fill="none" stroke="#3a3a3a" stroke-width="2" rx="2"/><text x="${x + w / 2}" y="502" font-family="IBM Plex Mono" font-size="26" fill="#999" text-anchor="middle">${esc(label)}</text>`);
		x += w + 14;
	};
	for (const s of stamps) push(s, "stamp");
	for (const o of outline) push(o, "outline");
	const titleSize = spec.title.length > 22 ? 72 : 96;
	return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
	<rect width="${W}" height="${H}" fill="#0a0a0a"/>
	<rect x="0" y="0" width="${W}" height="6" fill="#dc1f3a"/>
	<g transform="translate(96, 84) scale(2.2)">
		<path d="${DROP}" fill="#dc1f3a"/>
	</g>
	<text x="166" y="146" font-family="Anton" font-size="56" fill="#dc1f3a" letter-spacing="1">BLOODBANK</text>
	${spec.subtitle ? `<text x="96" y="235" font-family="IBM Plex Mono" font-size="28" fill="#666">${esc(spec.subtitle)}</text>` : ""}
	<text x="92" y="${spec.subtitle ? 330 : 320}" font-family="Anton" font-size="${titleSize}" fill="#fff3ec" letter-spacing="1">${esc(spec.title.toUpperCase())}</text>
	${bodyLines.map((l, i) => `<text x="96" y="${382 + i * 38}" font-family="IBM Plex Mono" font-size="26" fill="#999">${esc(l)}</text>`).join("\n	")}
	${chips.join("\n	")}
	<line x1="96" y1="556" x2="1104" y2="556" stroke="#262626" stroke-width="2"/>
	<text x="96" y="596" font-family="IBM Plex Mono" font-size="22" fill="#666">${esc(spec.footer ?? "bloodbank.sh — the unofficial Blood package index")}</text>
</svg>`;
}
function renderOg(key, spec) {
	const hit = cache.get(key);
	if (hit) return hit;
	const svg = svgFor(spec);
	const resvg = new Resvg(svg, {
		fitTo: {
			mode: "width",
			value: W
		},
		font: {
			fontFiles,
			loadSystemFonts: false
		},
		background: "#0a0a0a"
	});
	const png = Buffer.from(resvg.render().asPng());
	if (cache.size >= MAX_CACHE) cache.clear();
	cache.set(key, png);
	return png;
}
export { renderOg as t };

//# sourceMappingURL=og.js.map