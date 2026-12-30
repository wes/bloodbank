import { d as escape_html, l as attr, n as derived, o as stringify, r as ensure_array_like } from "../../../../../../chunks/server2.js";
import { t as Seo } from "../../../../../../chunks/Seo.js";
// src/routes/p/[owner]/[repo]/[...dir]/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		const p = derived(() => data.pkg);
		const installSnippet = derived(() => {
			if (p().bundled) return `deps: [Dep { name: "${p().name}" }]`;
			const spec = `github:${p().owner}/${p().repo}${p().latestTag ? "@" + p().latestTag : ""}`;
			return p().dir ? `# monorepo package — add the repo, then depend on "${p().name}"\nblood pkg add ${spec}` : `blood pkg add ${spec}`;
		});
		function timeAgo(iso) {
			if (!iso) return "—";
			const days = Math.floor((Date.now() - new Date(iso).getTime()) / 864e5);
			if (days === 0) return "today";
			if (days === 1) return "yesterday";
			if (days < 30) return `${days} days ago`;
			const months = Math.floor(days / 30);
			return months === 1 ? "a month ago" : `${months} months ago`;
		}
		Seo($$renderer, {
			title: `${stringify(p().name)} · bloodbank`,
			description: p().summary || `${p().name}: a package for the Blood programming language by ${p().owner}.`,
			url: `https://bloodbank.sh/p/${stringify(p().owner)}/${stringify(p().repo)}${p().dir ? "/" + p().dir : ""}`,
			image: `https://bloodbank.sh/og/p/${stringify(p().owner)}/${stringify(p().repo)}${p().dir ? "/" + p().dir : ""}`
		});
		$$renderer.push(`<!----> <div class="pkg-head"><div class="wrap"><div class="crumbs"><a href="/">bloodbank</a> / <a${attr("href", `https://github.com/${stringify(p().fullName)}`)} target="_blank" rel="noreferrer">${escape_html(p().fullName)}</a> `);
		if (p().dir) $$renderer.push(`<!--[0-->/ ${escape_html(p().dir)}`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div> <h1>${escape_html(p().name)} `);
		if (p().bundled) $$renderer.push(`<!--[0--><span class="tag-bundled">bundled with toolchain</span>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></h1> `);
		if (p().summary) $$renderer.push(`<!--[0--><p class="sum">${escape_html(p().summary)}</p>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <div class="meta-row">`);
		if (!p().bundled) {
			$$renderer.push(`<!--[0--><span>★ <b>${escape_html(p().stars.toLocaleString())}</b></span> `);
			if (p().latestTag) $$renderer.push(`<!--[0--><span>latest tag <b>${escape_html(p().latestTag)}</b></span>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]-->`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <span>pushed <b>${escape_html(timeAgo(p().pushedAt))}</b></span> `);
		if (p().license) $$renderer.push(`<!--[0--><span>license <b>${escape_html(p().license)}</b></span>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div></div></div> <div class="wrap"><div class="pkg-body"><main><h3>Install</h3> <pre class="snippet">${escape_html(installSnippet())}</pre> `);
		if (p().doc) $$renderer.push(`<!--[0--><h3>About</h3> <div class="doc-block">${escape_html(p().doc)}</div>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (p().deps.length > 0) {
			$$renderer.push(`<!--[0--><h3>Dependencies (${escape_html(p().deps.length)})</h3> <ul class="deps"><!--[-->`);
			const each_array = ensure_array_like(p().deps);
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let d = each_array[$$index];
				$$renderer.push(`<li>`);
				if (d.source === "bundled" && data.depLinks[d.name]) $$renderer.push(`<!--[0--><a${attr("href", data.depLinks[d.name])}>${escape_html(d.name)}</a><span class="src">bundled</span>`);
				else $$renderer.push(`<!--[-1--><span>${escape_html(d.name)}</span> <span class="src">${escape_html(d.source === "git" ? d.git ?? "git" : d.source)}</span>`);
				$$renderer.push(`<!--]--></li>`);
			}
			$$renderer.push(`<!--]--></ul>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (data.siblings.length > 0) {
			$$renderer.push(`<!--[0--><h3>Also in this repo</h3> <ul class="deps"><!--[-->`);
			const each_array_1 = ensure_array_like(data.siblings);
			for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
				let s = each_array_1[$$index_1];
				$$renderer.push(`<li><a${attr("href", `/p/${stringify(s.owner)}/${stringify(s.repo)}${s.dir ? "/" + s.dir : ""}`)}>${escape_html(s.name)}</a> `);
				if (s.summary) $$renderer.push(`<!--[0--><span class="src">${escape_html(s.summary.slice(0, 70))}</span>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></li>`);
			}
			$$renderer.push(`<!--]--></ul>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <h3>Manifest</h3> <pre class="snippet">${escape_html(p().raw.trim())}</pre></main> <aside><div class="box"><h4>Capabilities</h4> `);
		if (p().caps.length === 0) $$renderer.push(`<!--[0--><span class="cap pure">pure — no capabilities requested</span>`);
		else {
			$$renderer.push(`<!--[-1--><div class="meta" style="display:flex; gap:6px; flex-wrap:wrap;"><!--[-->`);
			const each_array_2 = ensure_array_like(p().caps);
			for (let $$index_2 = 0, $$length = each_array_2.length; $$index_2 < $$length; $$index_2++) {
				let c = each_array_2[$$index_2];
				$$renderer.push(`<span class="cap">${escape_html(c)}</span>`);
			}
			$$renderer.push(`<!--]--></div>`);
		}
		$$renderer.push(`<!--]--> `);
		if (p().testCaps.length > 0) {
			$$renderer.push(`<!--[0--><div class="row" style="margin-top:10px;"><span>tests also use</span></div> <div style="display:flex; gap:6px; flex-wrap:wrap;"><!--[-->`);
			const each_array_3 = ensure_array_like(p().testCaps);
			for (let $$index_3 = 0, $$length = each_array_3.length; $$index_3 < $$length; $$index_3++) {
				let c = each_array_3[$$index_3];
				$$renderer.push(`<span class="cap neutral">${escape_html(c)}</span>`);
			}
			$$renderer.push(`<!--]--></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (p().hasFfi) $$renderer.push(`<!--[0--><div class="row" style="margin-top:10px;"><span>links native code</span><b>ffi</b></div>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div> `);
		if (data.usedBy.length > 0) {
			$$renderer.push(`<!--[0--><div class="box"><h4>Used by ${escape_html(data.usedBy.length)} package${escape_html(data.usedBy.length === 1 ? "" : "s")}</h4> <ul class="deps"><!--[-->`);
			const each_array_4 = ensure_array_like(data.usedBy.slice(0, 10));
			for (let $$index_4 = 0, $$length = each_array_4.length; $$index_4 < $$length; $$index_4++) {
				let d = each_array_4[$$index_4];
				$$renderer.push(`<li><a${attr("href", `/p/${stringify(d.owner)}/${stringify(d.repo)}${d.dir ? "/" + d.dir : ""}`)}>${escape_html(d.name)}</a> <span class="src">${escape_html(d.bundled ? "toolchain" : d.owner + "/" + d.repo)}</span></li>`);
			}
			$$renderer.push(`<!--]--> `);
			if (data.usedBy.length > 10) $$renderer.push(`<!--[0--><li><span class="src">…and ${escape_html(data.usedBy.length - 10)} more</span></li>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></ul></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <div class="box"><h4>Repository</h4> <div class="row"><span>source</span><b><a${attr("href", `https://github.com/${stringify(p().fullName)}${p().dir ? `/tree/${p().defaultBranch}/${p().dir}` : ""}`)} target="_blank" rel="noreferrer">GitHub ↗</a></b></div> `);
		if (p().repoDescription) $$renderer.push(`<!--[0--><p style="font-size:13px; color:var(--text-dim); margin:8px 0 0;">${escape_html(p().repoDescription)}</p>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div> `);
		if (!p().bundled) $$renderer.push(`<!--[0--><div class="box" style="border-color: rgba(229,72,77,.25);"><h4 style="color: var(--blood);">Pre-alpha</h4> <p style="font-size:12.5px; color:var(--text-dim); margin:0;">Blood has no backward compatibility before 1.0 — expect this package to break between
						toolchain releases.</p></div>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></aside></div></div>`);
	});
}
export { _page as default };

//# sourceMappingURL=_page.svelte.js.map