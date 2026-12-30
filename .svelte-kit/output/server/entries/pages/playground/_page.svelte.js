import { d as escape_html, l as attr, r as ensure_array_like, t as attr_class, u as clsx } from "../../../chunks/server2.js";
import { t as Seo } from "../../../chunks/Seo.js";
// src/routes/playground/+page.svelte
function _page($$renderer) {
	const EXAMPLES = {
		fizzbuzz: {
			label: "fizzbuzz",
			code: `namespace play

pub fn main() needs { std.sys.Stdio } fails { std.sys.IoError } {
    let out = std.bytes.Bytes.with_capacity(256)
    for i in 1..=15 {
        if i % 15 == 0 {
            out.push_str("fizzbuzz")
        } else if i % 3 == 0 {
            out.push_str("fizz")
        } else if i % 5 == 0 {
            out.push_str("buzz")
        } else {
            out.push_u64(i)
        }
        out.push_str("\\n")
    }
    std.sys.Stdio.write_out(out)?
}
`
		},
		shapes: {
			label: "structs + match",
			code: `namespace play

@derive(Copy)
pub struct Point { x: i64, y: i64 }

@derive(Copy)
pub enum Shape { Dot, Line { a: Point, b: Point } }

pub fn area(s: Shape) -> i64 {
    match s {
        Shape.Line { a, b } => (b.x - a.x) * (b.y - a.y),
        Shape.Dot => 0,
    }
}

pub fn main() needs { std.sys.Stdio } fails { std.sys.IoError } {
    let s = Shape.Line { a: Point { x: 1, y: 2 }, b: Point { x: 5, y: 6 } }
    let out = std.bytes.Bytes.with_capacity(64)
    out.push_str("area = ")
    out.push_i64(area(s))
    out.push_str("\\n")
    std.sys.Stdio.write_out(out)?
}
`
		},
		sandbox: {
			label: "try the sandbox",
			code: `namespace play

// The playground grants caps: [.Stdio, .Clock, .Random] only.
// Blood's compiler enforces this: asking for the filesystem
// is refused at CHECK time, before anything runs. Try it.

pub fn main() needs { std.sys.Stdio, std.sys.Fs } fails { std.sys.IoError } {
    let secrets = std.sys.Fs.read_text("/etc/passwd")?
    std.sys.Stdio.write_out(secrets)?
}
`
		}
	};
	let code = EXAMPLES.fizzbuzz.code;
	let selected = "fizzbuzz";
	let running = false;
	Seo($$renderer, {
		title: "playground · bloodbank",
		description: "Run Blood code in your browser — real blood run on the server, sandboxed by Blood's own capability system.",
		url: "https://bloodbank.sh/playground"
	});
	$$renderer.push(`<!----> <div class="results"><div class="wrap"><h1>Playground</h1> <p class="lede">runs real <code>blood run</code> on the server, sandboxed by blood itself — <span class="stamp">caps: [.Stdio, .Clock, .Random]</span> — anything more is refused at
			check time.</p> <div class="play-bar svelte-j6hxly"><div class="examples svelte-j6hxly"><!--[-->`);
	const each_array = ensure_array_like(Object.entries(EXAMPLES));
	for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
		let [key, ex] = each_array[$$index];
		$$renderer.push(`<button${attr_class(clsx(["ex", { active: selected === key }]), "svelte-j6hxly")}>${escape_html(ex.label)}</button>`);
	}
	$$renderer.push(`<!--]--></div> <button class="run svelte-j6hxly"${attr("disabled", running, true)}>${escape_html("run ▸")}</button> <span class="hint svelte-j6hxly">⌘⏎</span></div> <div class="play-grid svelte-j6hxly"><textarea class="editor svelte-j6hxly" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Blood source code">`);
	const $$body = escape_html(code);
	if ($$body) $$renderer.push(`${$$body}`);
	$$renderer.push(`</textarea> <div${attr_class(clsx(["output", { err: false }]), "svelte-j6hxly")}>`);
	$$renderer.push(`<!--[-1--><div class="status dim svelte-j6hxly">output appears here — hit run</div>`);
	$$renderer.push(`<!--]--></div></div></div></div>`);
}
export { _page as default };

//# sourceMappingURL=_page.svelte.js.map