<script lang="ts">
	import Seo from '#lib/components/Seo.svelte';
	const EXAMPLES: Record<string, { label: string; code: string }> = {
		fizzbuzz: {
			label: 'fizzbuzz',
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
			label: 'structs + match',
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
			label: 'try the sandbox',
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

	let code = $state(EXAMPLES.fizzbuzz.code);
	let selected = $state('fizzbuzz');
	let running = $state(false);
	let result = $state<{
		ok: boolean;
		stdout: string;
		stderr: string;
		exitCode: number | null;
		timedOut: boolean;
		ms: number;
	} | null>(null);
	let errorMsg = $state<string | null>(null);

	function pickExample(key: string) {
		selected = key;
		code = EXAMPLES[key].code;
		result = null;
		errorMsg = null;
	}

	async function run() {
		if (running) return;
		running = true;
		errorMsg = null;
		result = null;
		try {
			const res = await fetch('/api/run', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ code })
			});
			const data = await res.json();
			if (!res.ok) errorMsg = data.error ?? `error ${res.status}`;
			else result = data;
		} catch {
			errorMsg = 'network error';
		} finally {
			running = false;
		}
	}

	function onKeydown(e: KeyboardEvent) {
		if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
			e.preventDefault();
			run();
			return;
		}
		if (e.key === 'Tab') {
			e.preventDefault();
			const el = e.currentTarget as HTMLTextAreaElement;
			const { selectionStart: s, selectionEnd: end } = el;
			code = code.slice(0, s) + '    ' + code.slice(end);
			requestAnimationFrame(() => el.setSelectionRange(s + 4, s + 4));
		}
	}
</script>

<Seo
	title="playground · bloodbank"
	description="Run Blood code in your browser — real blood run on the server, sandboxed by Blood's own capability system."
	url="https://bloodbank.sh/playground"
/>

<div class="results">
	<div class="wrap">
		<h1>Playground</h1>
		<p class="lede">
			runs real <code>blood run</code> on the server, sandboxed by blood itself —
			<span class="stamp">caps: [.Stdio, .Clock, .Random]</span> — anything more is refused at
			check time.
		</p>

		<div class="play-bar">
			<div class="examples">
				{#each Object.entries(EXAMPLES) as [key, ex] (key)}
					<button class={['ex', { active: selected === key }]} onclick={() => pickExample(key)}
						>{ex.label}</button
					>
				{/each}
			</div>
			<button class="run" onclick={run} disabled={running}>
				{running ? 'running…' : 'run ▸'}
			</button>
			<span class="hint">⌘⏎</span>
		</div>

		<div class="play-grid">
			<textarea
				class="editor"
				bind:value={code}
				onkeydown={onKeydown}
				spellcheck="false"
				autocapitalize="off"
				autocomplete="off"
				aria-label="Blood source code"
			></textarea>

			<div class={['output', { err: result !== null && !result.ok }]}>
				{#if errorMsg}
					<div class="status bad">{errorMsg}</div>
				{:else if result}
					<div class={['status', result.ok ? 'good' : 'bad']}>
						{#if result.timedOut}timed out after 10s{:else}exit {result.exitCode}{/if}
						· {result.ms} ms
					</div>
					{#if result.stdout}<pre class="stream">{result.stdout}</pre>{/if}
					{#if result.stderr}<pre class="stream stderr">{result.stderr}</pre>{/if}
					{#if !result.stdout && !result.stderr}<pre class="stream dim">(no output)</pre>{/if}
				{:else}
					<div class="status dim">output appears here — hit run</div>
				{/if}
			</div>
		</div>
	</div>
</div>

<style>
	.play-bar {
		display: flex;
		align-items: center;
		gap: 10px;
		margin-bottom: 12px;
		flex-wrap: wrap;
	}
	.examples {
		display: flex;
		gap: 8px;
		flex-wrap: wrap;
	}
	button {
		font-family: var(--mono);
		cursor: pointer;
	}
	.ex {
		background: transparent;
		border: 1px solid var(--rule);
		border-radius: 2px;
		color: var(--text-dim);
		font-size: 12px;
		padding: 5px 10px;
		letter-spacing: 0.03em;
	}
	.ex:hover {
		border-color: var(--rule-hot);
		color: var(--text);
	}
	.ex.active {
		border-color: var(--red);
		color: var(--cream);
	}
	.run {
		margin-left: auto;
		background: var(--red);
		border: none;
		border-radius: 2px;
		color: var(--cream);
		font-size: 13px;
		font-weight: 600;
		padding: 7px 18px;
		letter-spacing: 0.05em;
		text-transform: uppercase;
	}
	.run:hover {
		background: var(--red-hot);
	}
	.run:disabled {
		opacity: 0.6;
		cursor: wait;
	}
	.hint {
		color: var(--text-faint);
		font-size: 12px;
	}

	.play-grid {
		display: grid;
		grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
		gap: 12px;
		min-height: 480px;
	}
	@media (max-width: 860px) {
		.play-grid {
			grid-template-columns: minmax(0, 1fr);
			min-height: 0;
		}
	}

	.editor {
		background: var(--panel);
		border: 1px solid var(--rule);
		border-radius: 2px;
		color: var(--text);
		font-family: var(--mono);
		font-size: 13.5px;
		line-height: 1.7;
		padding: 16px;
		resize: vertical;
		min-height: 480px;
		outline: none;
		tab-size: 4;
		white-space: pre;
		overflow-wrap: normal;
		overflow-x: auto;
	}
	.editor:focus {
		border-color: var(--red);
	}

	.output {
		background: var(--panel);
		border: 1px solid var(--rule);
		border-radius: 2px;
		padding: 14px 16px;
		overflow: auto;
		min-height: 200px;
	}
	.output.err {
		border-color: color-mix(in srgb, var(--red) 55%, transparent);
	}
	.status {
		font-size: 12px;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		margin-bottom: 10px;
	}
	.status.good {
		color: var(--yellow);
	}
	.status.bad {
		color: var(--red-hot);
	}
	.status.dim,
	.dim {
		color: var(--text-faint);
	}
	pre.stream {
		margin: 0 0 10px;
		font-family: var(--mono);
		font-size: 13px;
		line-height: 1.65;
		white-space: pre-wrap;
		overflow-wrap: anywhere;
		color: var(--text);
	}
	pre.stream.stderr {
		color: var(--pink);
	}
</style>
