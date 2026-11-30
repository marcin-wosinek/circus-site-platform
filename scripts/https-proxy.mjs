#!/usr/bin/env node

// Manual control of the shared HTTPS proxy. `start`/`update` with
// LOCAL_HTTPS=1 keep it running automatically; this is for debugging.
//   run   foreground Caddy with logs (default)
//   stop  stop the background Caddy

import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { CliError } from './lib/cli-error.mjs';
import { runCli } from './lib/run-cli.mjs';
import { loadSiteRegistry } from './lib/site-registry.mjs';
import { stopHttpsProxy, writeCaddyfile } from './lib/https-proxy.mjs';

const platformDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const [command = 'run'] = process.argv.slice(2);

await runCli(async () => {
	if (command === 'stop') {
		console.log(stopHttpsProxy() === 'stopped' ? 'HTTPS proxy stopped.' : 'HTTPS proxy was not running.');
		return;
	}
	if (command !== 'run') throw new CliError(`Usage: node ${process.argv[1]} [run|stop]`);
	const caddyfile = writeCaddyfile(platformDir, loadSiteRegistry(platformDir));
	console.log(`Wrote ${caddyfile}`);
	console.log('+ caddy run --config .caddy/Caddyfile');
	const result = spawnSync('caddy', ['run', '--config', caddyfile, '--adapter', 'caddyfile'], { stdio: 'inherit' });
	if (result.error) throw new CliError(`Could not run caddy (${result.error.message}). Install it with: brew install caddy`);
	if (result.status !== 0) throw new CliError(`caddy exited with status ${result.status}`);
});
