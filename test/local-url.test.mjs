import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { buildCaddyfile, resolveLocalUrl } from '../scripts/lib/local-url.mjs';
import { createWpEnvOverride } from '../scripts/lib/wp-env-override.mjs';

const site = { port: 9788 };

test('local URLs default to HTTP on the registered port', () => {
	assert.equal(resolveLocalUrl('acro-agenda.es', site, {}), 'http://localhost:9788');
	assert.equal(resolveLocalUrl('acro-agenda.es', site, { LOCAL_HTTPS: '0' }), 'http://localhost:9788');
});

test('LOCAL_HTTPS=1 uses the site-id .localhost host', () => {
	assert.equal(resolveLocalUrl('acro-agenda.es', site, { LOCAL_HTTPS: '1' }), 'https://acro-agenda.es.localhost');
});

test('LOCAL_URL overrides the derived local URL', () => {
	assert.equal(
		resolveLocalUrl('acro-agenda.es', site, { LOCAL_HTTPS: '1', LOCAL_URL: 'http://example.test' }),
		'http://example.test',
	);
});

test('the Caddyfile proxies every registered site to its wp-env port', () => {
	const caddyfile = buildCaddyfile({ sites: { 'a.es': { port: 9001 }, 'b.com': { port: 9002 } } });
	assert.match(caddyfile, /a\.es\.localhost \{\n\ttls internal\n\treverse_proxy localhost:9001\n\}/);
	assert.match(caddyfile, /b\.com\.localhost \{\n\ttls internal\n\treverse_proxy localhost:9002\n\}/);
});

test('wp-env overrides pass the HTTPS URL only when a site URL is given', () => {
	const siteDir = resolve('sites/example.test');
	const plain = createWpEnvOverride({}, siteDir, resolve('.'), []).config;
	assert.equal(plain.CIRCUS_SITE_PLATFORM_LOCAL_URL, undefined);
	assert.equal(plain.WP_CONTENT_URL, undefined);
	const { config } = createWpEnvOverride({}, siteDir, resolve('.'), [], { siteUrl: 'https://example.test.localhost' });
	assert.equal(config.CIRCUS_SITE_PLATFORM_LOCAL_URL, 'https://example.test.localhost');
	assert.equal(config.WP_CONTENT_URL, 'https://example.test.localhost/wp-content');
	assert.equal(config.WP_HOME, undefined);
});

test('the HTTPS proxy reloads a running Caddy and starts one otherwise', async () => {
	const { mkdtempSync, readFileSync, rmSync } = await import('node:fs');
	const { tmpdir } = await import('node:os');
	const { ensureHttpsProxy, stopHttpsProxy } = await import('../scripts/lib/https-proxy.mjs');
	const dir = mkdtempSync(resolve(tmpdir(), 'https-proxy-'));
	try {
		const registry = { sites: { 'a.es': { port: 9001 } } };
		const calls = [];
		const running = (args) => (calls.push(args[0]), { status: 0 });
		assert.equal(ensureHttpsProxy(dir, registry, { run: running }), 'reloaded');
		assert.deepEqual(calls, ['reload']);
		assert.match(readFileSync(resolve(dir, '.caddy/Caddyfile'), 'utf8'), /a\.es\.localhost/);

		calls.length = 0;
		const stopped = (args) => (calls.push(args[0]), { status: args[0] === 'reload' ? 1 : 0 });
		assert.equal(ensureHttpsProxy(dir, registry, { run: stopped }), 'started');
		assert.deepEqual(calls, ['reload', 'start']);

		assert.throws(
			() => ensureHttpsProxy(dir, registry, { run: () => ({ status: 1, stderr: 'bind: permission denied' }) }),
			/Could not start the HTTPS proxy[\s\S]*permission denied/,
		);
		assert.throws(() => ensureHttpsProxy(dir, registry, { run: () => ({ error: new Error('ENOENT') }) }), /brew install caddy/);
		assert.equal(stopHttpsProxy({ run: () => ({ status: 1 }) }), 'not-running');
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});
