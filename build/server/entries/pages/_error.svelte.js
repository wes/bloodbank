import { c as getContext, d as escape_html, i as head } from "../../chunks/server2.js";
// node_modules/@sveltejs/kit/src/runtime/app/state/server.js
function context() {
	return getContext("__request__");
}
var page = {
	get data() {
		return context().page.data;
	},
	get error() {
		return context().page.error;
	},
	get form() {
		return context().page.form;
	},
	get params() {
		return context().page.params;
	},
	get route() {
		return context().page.route;
	},
	get shallow() {
		return context().page.shallow;
	},
	get state() {
		return context().page.state;
	},
	get status() {
		return context().page.status;
	},
	get url() {
		return context().page.url;
	}
};
// src/routes/+error.svelte
function _error($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		head("1j96wlh", $$renderer, ($$renderer) => {
			$$renderer.title(($$renderer) => {
				$$renderer.push(`<title>${escape_html(page.status)} · bloodbank</title>`);
			});
		});
		$$renderer.push(`<div class="results"><div class="wrap err-wrap svelte-1j96wlh"><h1 class="code svelte-1j96wlh">${escape_html(page.status)}</h1> <p class="msg svelte-1j96wlh">`);
		if (page.status === 404) $$renderer.push(`<!--[0-->nothing here. the package may not be indexed yet — the index refreshes on a schedule.`);
		else $$renderer.push(`<!--[-1-->${escape_html(page.error?.message ?? "something went wrong.")}`);
		$$renderer.push(`<!--]--></p> <p><a class="back svelte-1j96wlh" href="/">← back to the index</a></p></div></div>`);
	});
}
export { _error as default };

//# sourceMappingURL=_error.svelte.js.map