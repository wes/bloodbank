// Playground runner: executes a Blood program in a throwaway project directory.
//
// Sandboxing is layered:
// 1. Blood's own capability system — the generated package.blood grants only
//    [.Stdio, .Clock, .Random], so the COMPILER refuses Fs/Net/Process/Env use.
// 2. Wall-clock timeout with process-group kill.
// 3. Output and source-size caps, a concurrency gate, and (in the route) a
//    per-IP rate limit. In production the whole app runs inside a microVM.

import { spawn } from 'node:child_process';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir, homedir } from 'node:os';
import path from 'node:path';
import manifest from '../playground/package.blood.txt?raw';

const RUN_TIMEOUT_MS = 10_000;
const MAX_OUTPUT = 64 * 1024;
export const MAX_SOURCE = 32 * 1024;

const MAX_CONCURRENT = 2;
const MAX_QUEUED = 6;

function bloodBin(): string {
	if (process.env.BLOOD_BIN) return process.env.BLOOD_BIN;
	const local = path.join(homedir(), '.blood', 'bin', 'blood');
	return existsSync(local) ? local : 'blood';
}

export interface RunResult {
	ok: boolean;
	stdout: string;
	stderr: string;
	exitCode: number | null;
	timedOut: boolean;
	ms: number;
}

let running = 0;
let queued = 0;
const waiters: (() => void)[] = [];

async function acquire(): Promise<boolean> {
	if (running < MAX_CONCURRENT) {
		running++;
		return true;
	}
	if (queued >= MAX_QUEUED) return false;
	queued++;
	await new Promise<void>((resolve) => waiters.push(resolve));
	queued--;
	running++;
	return true;
}

function release() {
	running--;
	waiters.shift()?.();
}

export async function runBlood(code: string): Promise<RunResult | 'busy'> {
	if (!(await acquire())) return 'busy';
	const started = Date.now();
	let dir: string | null = null;
	try {
		dir = await mkdtemp(path.join(tmpdir(), 'bloodbank-play-'));
		await writeFile(path.join(dir, 'package.blood'), manifest);
		await writeFile(path.join(dir, 'main.blood'), code);

		return await new Promise<RunResult>((resolve) => {
			const child = spawn(bloodBin(), ['run', '--no-color'], {
				cwd: dir!,
				detached: true,
				stdio: ['ignore', 'pipe', 'pipe'],
				env: { ...process.env, NO_COLOR: '1' }
			});

			let stdout = '';
			let stderr = '';
			let timedOut = false;
			let done = false;

			const killGroup = () => {
				try {
					process.kill(-child.pid!, 'SIGKILL');
				} catch {
					child.kill('SIGKILL');
				}
			};

			const timer = setTimeout(() => {
				timedOut = true;
				killGroup();
			}, RUN_TIMEOUT_MS);

			const cap = (cur: string, chunk: Buffer) => {
				if (cur.length >= MAX_OUTPUT) {
					killGroup();
					return cur;
				}
				return cur + chunk.toString('utf8').slice(0, MAX_OUTPUT - cur.length);
			};
			child.stdout.on('data', (d: Buffer) => (stdout = cap(stdout, d)));
			child.stderr.on('data', (d: Buffer) => (stderr = cap(stderr, d)));

			const finish = (exitCode: number | null) => {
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
			child.on('close', (codeNum) => finish(codeNum));
			child.on('error', (err) => {
				stderr += `\nfailed to start blood: ${err.message}`;
				finish(null);
			});
		});
	} finally {
		release();
		if (dir) rm(dir, { recursive: true, force: true }).catch(() => {});
	}
}
