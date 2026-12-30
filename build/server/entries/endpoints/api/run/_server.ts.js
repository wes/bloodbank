import { r as json } from "../../../../chunks/exports.js";
import { spawn } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import path from "node:path";
// src/lib/playground/package.blood.txt?raw
var package_blood_default = "Package {\n    name: \"play\"\n    version: \"0.1.0\"\n    entry: \"play.main\"\n    caps: [.Stdio, .Clock, .Random]\n}\n";
// src/lib/server/run.ts
var RUN_TIMEOUT_MS = 1e4;
var MAX_OUTPUT = 65536;
var MAX_SOURCE = 32768;
var MAX_CONCURRENT = 2;
var MAX_QUEUED = 6;
function bloodBin() {
	if (process.env.BLOOD_BIN) return process.env.BLOOD_BIN;
	const local = path.join(homedir(), ".blood", "bin", "blood");
	return existsSync(local) ? local : "blood";
}
var running = 0;
var queued = 0;
var waiters = [];
async function acquire() {
	if (running < MAX_CONCURRENT) {
		running++;
		return true;
	}
	if (queued >= MAX_QUEUED) return false;
	queued++;
	await new Promise((resolve) => waiters.push(resolve));
	queued--;
	running++;
	return true;
}
function release() {
	running--;
	waiters.shift()?.();
}
async function runBlood(code) {
	if (!await acquire()) return "busy";
	const started = Date.now();
	let dir = null;
	try {
		dir = await mkdtemp(path.join(tmpdir(), "bloodbank-play-"));
		await writeFile(path.join(dir, "package.blood"), package_blood_default);
		await writeFile(path.join(dir, "main.blood"), code);
		return await new Promise((resolve) => {
			const child = spawn(bloodBin(), ["run", "--no-color"], {
				cwd: dir,
				detached: true,
				stdio: [
					"ignore",
					"pipe",
					"pipe"
				],
				env: {
					...process.env,
					NO_COLOR: "1"
				}
			});
			let stdout = "";
			let stderr = "";
			let timedOut = false;
			let done = false;
			const killGroup = () => {
				try {
					process.kill(-child.pid, "SIGKILL");
				} catch {
					child.kill("SIGKILL");
				}
			};
			const timer = setTimeout(() => {
				timedOut = true;
				killGroup();
			}, RUN_TIMEOUT_MS);
			const cap = (cur, chunk) => {
				if (cur.length >= MAX_OUTPUT) {
					killGroup();
					return cur;
				}
				return cur + chunk.toString("utf8").slice(0, MAX_OUTPUT - cur.length);
			};
			child.stdout.on("data", (d) => stdout = cap(stdout, d));
			child.stderr.on("data", (d) => stderr = cap(stderr, d));
			const finish = (exitCode) => {
				if (done) return;
				done = true;
				clearTimeout(timer);
				resolve({
					ok: exitCode === 0 && !timedOut,
					stdout,
					stderr,
					exitCode,
					timedOut,
					ms: Date.now() - started
				});
			};
			child.on("close", (codeNum) => finish(codeNum));
			child.on("error", (err) => {
				stderr += `\nfailed to start blood: ${err.message}`;
				finish(null);
			});
		});
	} finally {
		release();
		if (dir) rm(dir, {
			recursive: true,
			force: true
		}).catch(() => {});
	}
}
// src/routes/api/run/+server.ts
var WINDOW_MS = 6e4;
var MAX_PER_WINDOW = 12;
var hits = /* @__PURE__ */ new Map();
function limited(ip) {
	const now = Date.now();
	const list = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
	if (list.length >= MAX_PER_WINDOW) {
		hits.set(ip, list);
		return true;
	}
	list.push(now);
	hits.set(ip, list);
	if (hits.size > 1e4) hits.clear();
	return false;
}
var POST = async ({ request, getClientAddress }) => {
	let body;
	try {
		body = await request.json();
	} catch {
		return json({ error: "bad request" }, { status: 400 });
	}
	const code = body.code ?? "";
	if (typeof code !== "string" || code.length === 0) return json({ error: "no code" }, { status: 400 });
	if (code.length > 32768) return json({ error: `source too large (max ${MAX_SOURCE / 1024} KB)` }, { status: 413 });
	if (limited(getClientAddress())) return json({ error: "rate limited — slow down a little" }, { status: 429 });
	const result = await runBlood(code);
	if (result === "busy") return json({ error: "playground is busy — try again in a moment" }, { status: 503 });
	return json(result);
};
export { POST };

//# sourceMappingURL=_server.ts.js.map