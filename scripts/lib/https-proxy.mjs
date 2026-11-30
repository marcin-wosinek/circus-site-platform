import { closeSync, mkdirSync, openSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { CliError } from './cli-error.mjs';
import { buildCaddyfile } from './local-url.mjs';

// One background Caddy serves every registered site. Site commands keep it
// running with the current sites.json; nothing stops it automatically.

export function caddyfilePath(platformDir) {
	return resolve(platformDir, '.caddy', 'Caddyfile');
}

export function caddyLogPath(platformDir) {
	return resolve(platformDir, '.caddy', 'caddy.log');
}

export function writeCaddyfile(platformDir, registry) {
	const path = caddyfilePath(platformDir);
	mkdirSync(dirname(path), { recursive: true });
	writeFileSync(path, buildCaddyfile(registry));
	return path;
}

// `caddy start` hands its stdout/stderr to the background process, so piping
// them would block spawnSync until Caddy exits. The log file receives them.
function defaultRun(args, { logFile } = {}) {
	if (!logFile) return spawnSync('caddy', args, { encoding: 'utf8' });
	const fd = openSync(logFile, 'a');
	try {
		const result = spawnSync('caddy', args, { stdio: ['ignore', fd, fd] });
		if (result.status !== 0 && !result.error) result.stderr = readFileSync(logFile, 'utf8');
		return result;
	} finally {
		closeSync(fd);
	}
}

function failure(result, action) {
	if (result.error) return `Could not run caddy (${result.error.message}). Install it with: brew install caddy`;
	const detail = `${result.stderr ?? ''}`.trim().split(/\r?\n/).slice(-3).join('\n');
	return `Could not ${action} the HTTPS proxy (caddy exited with status ${result.status}).${detail ? `\n${detail}` : ''}`;
}

// Reloads a running Caddy with the regenerated config, or starts one in the
// background. Returns 'reloaded' or 'started'.
export function ensureHttpsProxy(platformDir, registry, { run = defaultRun } = {}) {
	const config = writeCaddyfile(platformDir, registry);
	const configArgs = ['--config', config, '--adapter', 'caddyfile'];
	const reload = run(['reload', ...configArgs]);
	if (reload.error) throw new CliError(failure(reload, 'reload'));
	if (reload.status === 0) return 'reloaded';
	const start = run(['start', ...configArgs], { logFile: caddyLogPath(platformDir) });
	if (start.error || start.status !== 0) throw new CliError(failure(start, 'start'));
	return 'started';
}

export function stopHttpsProxy({ run = defaultRun } = {}) {
	const result = run(['stop']);
	if (result.error) throw new CliError(failure(result, 'stop'));
	return result.status === 0 ? 'stopped' : 'not-running';
}
