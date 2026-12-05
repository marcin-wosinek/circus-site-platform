import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { writeJsonFile } from '../scripts/lib/json-file.mjs';
import { resolvePluginDownloads } from '../scripts/lib/plugin-downloads.mjs';
import { fairPluginSlug, stageWpEnvPluginSources } from '../scripts/lib/wp-env-plugin-sources.mjs';
import { createWpEnvOverride } from '../scripts/lib/wp-env-override.mjs';
import { themeSlugFromSource } from '../scripts/lib/theme-source.mjs';
import {
	parseSiteFingerprint,
	productionThemeSlugs,
	verifyImportedSite,
} from '../scripts/lib/import-verification.mjs';

const platformDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function run(script, args) {
	return spawnSync(process.execPath, [resolve(platformDir, script), ...args], {
		cwd: platformDir,
		encoding: 'utf8',
	});
}

test('import requires an explicit apply flag', () => {
	const result = run('scripts/import-production.mjs', ['circus-it.eu']);
	assert.equal(result.status, 0);
	assert.match(result.stdout, /--apply/);
});

test('import rejects an unknown site before doing work', () => {
	const result = run('scripts/import-production.mjs', ['not-managed']);
	assert.equal(result.status, 1);
	assert.match(result.stderr, /Unknown site "not-managed"/);
});

test('site commands require a registered site', () => {
	const result = run('scripts/site-command.mjs', ['start', 'not-managed']);
	assert.equal(result.status, 1);
	assert.match(result.stderr, /Unknown site "not-managed"/);
});

test('bootstrap requires a registered site', () => {
	const result = run('scripts/bootstrap-site.mjs', ['not-managed']);
	assert.equal(result.status, 1);
	assert.match(result.stderr, /Unknown site "not-managed"/);
});

test('pull requires a registered site', () => {
	const result = spawnSync('npm', ['run', 'pull', '--', 'not-managed'], {
		cwd: platformDir,
		encoding: 'utf8',
	});
	assert.equal(result.status, 1);
	assert.match(result.stderr, /Unknown site "not-managed"/);
});

test('generated JSON files use the repository formatting', (context) => {
	const directory = mkdtempSync(resolve(tmpdir(), 'circus-site-platform-'));
	context.after(() => rmSync(directory, { recursive: true }));
	const path = resolve(directory, '.wp-env.json');
	writeJsonFile(path, { plugins: ['example'], config: { WP_DEBUG: true } });

	assert.equal(
		readFileSync(path, 'utf8'),
		'{\n  "plugins": [\n    "example"\n  ],\n  "config": {\n    "WP_DEBUG": true\n  }\n}\n',
	);
});

test('theme slugs are derived from local folders and remote ZIP sources', () => {
	assert.equal(themeSlugFromSource('./circus-it'), 'circus-it');
	assert.equal(themeSlugFromSource('https://downloads.wordpress.org/theme/blockbase.zip'), 'blockbase');
	assert.throws(() => themeSlugFromSource('https://example.test/theme.tar.gz'), /Cannot derive a theme slug/);
});

test('production theme selection lists the parent before the active child', () => {
	assert.deepEqual(
		productionThemeSlugs({ template: 'twentytwentyfive', stylesheet: 'twentytwentyfive' }, 'inercias.es'),
		['twentytwentyfive'],
	);
	assert.deepEqual(
		productionThemeSlugs({ template: 'twentytwentyfive', stylesheet: 'inercias' }, 'inercias.es'),
		['twentytwentyfive', 'inercias'],
	);
	assert.throws(
		() => productionThemeSlugs({ template: 'twentytwentyfive', stylesheet: '--force' }, 'inercias.es'),
		/invalid theme slug/,
	);
});

test('import verification reports local values that differ from production', () => {
	const production = { stylesheet: 'blockbase', published_pages: 8 };
	assert.doesNotThrow(() => verifyImportedSite(production, { ...production }, 'example.test'));
	assert.throws(
		() => verifyImportedSite(production, { stylesheet: 'blockbase', published_pages: 1 }, 'example.test'),
		/published_pages: production=8, local=1/,
	);
});

test('site fingerprints must be valid JSON objects', () => {
	assert.deepEqual(parseSiteFingerprint('{"stylesheet":"blockbase"}\n', 'WordPress'), { stylesheet: 'blockbase' });
	assert.deepEqual(parseSiteFingerprint('status\n{"stylesheet":"blockbase"}\ndone\n', 'WordPress'), { stylesheet: 'blockbase' });
	assert.throws(() => parseSiteFingerprint('not json', 'WordPress'), /valid site fingerprint/);
});

test('local wp-env overrides mount the email-blocking must-use plugin', () => {
	assert.deepEqual(
		createWpEnvOverride(
			{ mappings: { 'wp-content/uploads': './import/uploads' } },
			resolve(platformDir, 'sites/example.test'),
			platformDir,
			['./plugin'],
		),
		{
			plugins: ['./plugin'],
			config: { CIRCUS_SITE_PLATFORM_TEST_ENVIRONMENT: true },
			mappings: {
				'wp-content/uploads': './import/uploads',
				'wp-content/mu-plugins': '../../wp-env/mu-plugins',
			},
		},
	);
});

test('bootstrap wp-env overrides can defer plugin mounting', () => {
	assert.deepEqual(
		createWpEnvOverride(
			{ plugins: ['https://example.test/plugin.zip'] },
			resolve(platformDir, 'sites/example.test'),
			platformDir,
			[],
		),
		{
			plugins: [],
			config: { CIRCUS_SITE_PLATFORM_TEST_ENVIRONMENT: true },
			mappings: {
				'wp-content/mu-plugins': '../../wp-env/mu-plugins',
			},
		},
	);
});

test('local wp-env overrides mark the test environment and keep site constants', () => {
	const override = createWpEnvOverride(
		{
			config: { WP_DEBUG: true, WP_DEVELOPMENT_MODE: 'theme' },
			mappings: { 'wp-content/uploads': './import/uploads', 'wp-content/import': './import/db' },
		},
		resolve(platformDir, 'sites/example.test'),
		platformDir,
		[],
	);

	assert.deepEqual(override.config, {
		WP_DEBUG: true,
		WP_DEVELOPMENT_MODE: 'theme',
		CIRCUS_SITE_PLATFORM_TEST_ENVIRONMENT: true,
	});
	assert.deepEqual(override.mappings, {
		'wp-content/uploads': './import/uploads',
		'wp-content/import': './import/db',
		'wp-content/mu-plugins': '../../wp-env/mu-plugins',
	});
	assert.deepEqual(override.plugins, []);
});

test('the test environment marker cannot be disabled by site configuration', () => {
	const override = createWpEnvOverride(
		{ config: { CIRCUS_SITE_PLATFORM_TEST_ENVIRONMENT: false } },
		resolve(platformDir, 'sites/example.test'),
		platformDir,
		[],
	);

	assert.equal(override.config.CIRCUS_SITE_PLATFORM_TEST_ENVIRONMENT, true);
});

test('plugin downloads use one fair release and WordPress.org for other plugins', async () => {
	const requests = [];
	const fetchImpl = async (url) => {
		requests.push(url);
		return {
			ok: true,
			json: async () => [{
				tag_name: 'build-2',
				draft: false,
				assets: [
					{ name: 'fair-events.1.2.3.zip', browser_download_url: 'https://example.test/fair-events.zip' },
					{ name: 'fair-form.2.3.4.zip', browser_download_url: 'https://example.test/fair-form.zip' },
				],
			}],
		};
	};

	assert.deepEqual(
		await resolvePluginDownloads(
			['fair-events/fair-events.php', 'akismet/akismet.php', 'fair-form/fair-form.php'],
			{ fetchImpl },
		),
		[
			'https://example.test/fair-events.zip',
			'https://downloads.wordpress.org/plugin/akismet.zip',
			'https://example.test/fair-form.zip',
		],
	);
	assert.equal(requests.length, 1);
});

test('plugin downloads accept PHP arrays encoded as objects with numeric keys', async () => {
	assert.deepEqual(
		await resolvePluginDownloads({ 0: 'akismet/akismet.php', 3: 'hello.php' }),
		[
			'https://downloads.wordpress.org/plugin/akismet.zip',
			'https://downloads.wordpress.org/plugin/hello.zip',
		],
	);
	assert.deepEqual(await resolvePluginDownloads({}), []);
});

test('plugin downloads skip hosting plugins without a public download', async () => {
	assert.deepEqual(
		await resolvePluginDownloads([
			'hostinger-ai-assistant/hostinger-ai-assistant.php',
			'hostinger/hostinger.php',
			'hostinger-easy-onboarding/hostinger-easy-onboarding.php',
			'hostinger-reach/hostinger-reach.php',
		]),
		[
			'https://downloads.wordpress.org/plugin/hostinger.zip',
			'https://downloads.wordpress.org/plugin/hostinger-reach.zip',
		],
	);
});

test('plugin downloads reject malformed active plugin options', async () => {
	for (const value of [null, false, 'akismet/akismet.php', { plugin: 'akismet/akismet.php' }, { 2: false }, [42]]) {
		await assert.rejects(resolvePluginDownloads(value), /not a list of plugin entry files/);
	}
});

test('plugin downloads can pin a fair release tag', async () => {
	let requestedUrl;
	const fetchImpl = async (url) => {
		requestedUrl = url;
		return {
			ok: true,
			json: async () => ({
				tag_name: 'build/a',
				draft: false,
				assets: [{ name: 'fair-events.1.2.3.zip', browser_download_url: 'https://example.test/fair-events.zip' }],
			}),
		};
	};

	await resolvePluginDownloads(['fair-events/fair-events.php'], { fetchImpl, fairRelease: 'build/a' });
	assert.match(requestedUrl, /releases\/tags\/build%2Fa$/);
});

test('plugin downloads activate non-experimental plugins before experimental variants', async () => {
	const fetchImpl = async () => ({
		ok: true,
		json: async () => [{
			tag_name: 'build-2',
			draft: false,
			assets: [
				{ name: 'fair-events-experimental.1.0.0.zip', browser_download_url: 'https://example.test/fair-events-experimental.zip' },
				{ name: 'fair-events.2.0.0.zip', browser_download_url: 'https://example.test/fair-events.zip' },
			],
		}],
	});

	assert.deepEqual(
		await resolvePluginDownloads(
			['fair-events-experimental/plugin.php', 'akismet/akismet.php', 'fair-events/plugin.php'],
			{ fetchImpl },
		),
		[
			'https://downloads.wordpress.org/plugin/akismet.zip',
			'https://example.test/fair-events.zip',
			'https://example.test/fair-events-experimental.zip',
		],
	);
});

test('versioned fair release assets get stable wp-env plugin slugs', () => {
	assert.equal(
		fairPluginSlug('https://github.com/example/releases/download/build/fair-events.1.12.0-57-gc1d1e0fd.zip'),
		'fair-events',
	);
	assert.equal(fairPluginSlug('https://downloads.wordpress.org/plugin/akismet.zip'), undefined);
});

test('refreshing a staged fair plugin preserves the previous version', async (context) => {
	const siteDir = mkdtempSync(resolve(tmpdir(), 'circus-site-platform-'));
	context.after(() => rmSync(siteDir, { recursive: true }));
	const cacheDir = resolve(siteDir, '.wp-env-plugins');
	mkdirSync(resolve(cacheDir, 'fair-events'), { recursive: true });
	writeJsonFile(resolve(cacheDir, 'sources.json'), {
		'fair-events': 'https://example.test/fair-events.1.0.0.zip',
	});

	const archiveDir = resolve(siteDir, 'archive');
	mkdirSync(resolve(archiveDir, 'fair-events'), { recursive: true });
	writeFileSync(resolve(archiveDir, 'fair-events/fair-events.php'), '/* Version: 2.0.0 */\n');
	const zip = spawnSync('zip', ['-qr', 'fair-events.zip', 'fair-events'], { cwd: archiveDir, encoding: 'utf8' });
	assert.equal(zip.status, 0, zip.stderr);
	const archive = readFileSync(resolve(archiveDir, 'fair-events.zip'));
	const sources = await stageWpEnvPluginSources(
		['https://example.test/fair-events.2.0.0.zip'],
		siteDir,
		{
			refresh: true,
			fetchImpl: async () => ({ ok: true, arrayBuffer: async () => archive }),
		},
	);

	assert.deepEqual(sources, ['./.wp-env-plugins/fair-events']);
	assert.match(readFileSync(resolve(cacheDir, 'fair-events/fair-events.php'), 'utf8'), /Version: 2\.0\.0/);
});
