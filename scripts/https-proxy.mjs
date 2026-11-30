#!/usr/bin/env node

// Serves every registered site at https://<site-id>.localhost through Caddy,
// proxying to the site's wp-env port. Runs in the foreground until stopped.

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { CliError } from './lib/cli-error.mjs';
import { runCli } from './lib/run-cli.mjs';
import { loadSiteRegistry } from './lib/site-registry.mjs';
import { buildCaddyfile } from './lib/local-url.mjs';

const platformDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');

await runCli(async () => {
	const caddyfile = resolve(platformDir, '.caddy', 'Caddyfile');
	mkdirSync(dirname(caddyfile), { recursive: true });
	writeFileSync(caddyfile, buildCaddyfile(loadSiteRegistry(platformDir)));
	console.log(`Wrote ${caddyfile}`);
	console.log('+ caddy run --config .caddy/Caddyfile');
	const result = spawnSync('caddy', ['run', '--config', caddyfile, '--adapter', 'caddyfile'], { stdio: 'inherit' });
	if (result.error) throw new CliError(`Could not run caddy (${result.error.message}). Install it with: brew install caddy`);
	if (result.status !== 0) throw new CliError(`caddy exited with status ${result.status}`);
});
