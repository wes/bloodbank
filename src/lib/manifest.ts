// Tolerant parser for `package.blood` manifests.
// Blood manifests are a single `Package { ... }` struct literal, optionally
// preceded by `///` doc comment lines. Pre-alpha syntax drifts between
// releases, so this extracts fields leniently instead of fully parsing Blood.

export interface ParsedDep {
	name: string;
	source: 'bundled' | 'path' | 'git';
	git?: string; // github:owner/repo@tag style spec when source is git
}

export interface ParsedManifest {
	name: string | null;
	doc: string; // leading /// doc comment, joined
	caps: string[]; // e.g. [".Fs", ".Net"]
	testCaps: string[];
	deps: ParsedDep[];
	testDeps: ParsedDep[];
	hasFfi: boolean;
}

function extractBalanced(src: string, openIdx: number, open: string, close: string): string | null {
	let depth = 0;
	for (let i = openIdx; i < src.length; i++) {
		const ch = src[i];
		if (ch === open) depth++;
		else if (ch === close) {
			depth--;
			if (depth === 0) return src.slice(openIdx + 1, i);
		}
	}
	return null;
}

function fieldArray(body: string, field: string): string | null {
	const m = new RegExp(`(?:^|[\\s{,])${field}\\s*:\\s*\\[`).exec(body);
	if (!m) return null;
	return extractBalanced(body, m.index + m[0].length - 1, '[', ']');
}

function parseCaps(raw: string | null): string[] {
	if (!raw) return [];
	return raw
		.split(',')
		.map((s) => s.trim())
		.filter((s) => s.startsWith('.'));
}

function parseDeps(raw: string | null): ParsedDep[] {
	if (!raw) return [];
	const deps: ParsedDep[] = [];
	const re = /Dep\s*\{/g;
	let m: RegExpExecArray | null;
	while ((m = re.exec(raw))) {
		const body = extractBalanced(raw, m.index + m[0].length - 1, '{', '}');
		if (!body) continue;
		const name = /name\s*:\s*"([^"]+)"/.exec(body)?.[1];
		if (!name) continue;
		const dep: ParsedDep = { name, source: 'bundled' };
		if (/source\s*:\s*\.Path/.test(body)) dep.source = 'path';
		if (/source\s*:\s*\.Git/.test(body)) {
			dep.source = 'git';
			dep.git = /"((?:github:)[^"]+)"/.exec(body)?.[1];
		}
		deps.push(dep);
	}
	return deps;
}

export function parseManifest(src: string): ParsedManifest {
	const docLines: string[] = [];
	for (const line of src.split('\n')) {
		const t = line.trim();
		if (t.startsWith('///')) docLines.push(t.replace(/^\/\/\/\s?/, ''));
		else if (t === '' && docLines.length === 0) continue;
		else if (t.startsWith('//')) continue;
		else break;
	}

	const pkgIdx = src.search(/Package\s*\{/);
	let body = '';
	if (pkgIdx >= 0) {
		const braceIdx = src.indexOf('{', pkgIdx);
		body = extractBalanced(src, braceIdx, '{', '}') ?? '';
	}

	const ffiMatch = /ffi\s*:\s*(\.?\w+)/.exec(body);
	return {
		name: /name\s*:\s*"([^"]+)"/.exec(body)?.[1] ?? null,
		doc: docLines.join('\n').trim(),
		caps: parseCaps(fieldArray(body, 'caps')),
		testCaps: parseCaps(fieldArray(body, 'test_caps')),
		deps: parseDeps(fieldArray(body, 'deps')),
		testDeps: parseDeps(fieldArray(body, 'test_deps')),
		hasFfi: !!ffiMatch && ffiMatch[1] !== '.None'
	};
}

/** First sentence-ish summary of a doc comment, markdown-ish stripped. */
export function docSummary(doc: string): string {
	const text = doc
		.replace(/[^.!?\n]*EARLY PRE-ALPHA[^.!?]*[.!?]\s*/gi, '')
		.replace(/[^.!?\n]*\bUNAUDITED\b[^.!?]*[.!?]\s*/gi, '')
		.replace(/\s*Do not use (them |it )?in production\.\s*/gi, ' ')
		.replace(/\s*(Their |Its |The )?APIs? will change\.\s*/gi, ' ')
		.replace(/`/g, '')
		.trim();
	const firstPara = text.split(/\n\s*\n/)[0]?.replace(/\n/g, ' ') ?? '';
	return firstPara.length > 220 ? firstPara.slice(0, 217) + '…' : firstPara;
}
