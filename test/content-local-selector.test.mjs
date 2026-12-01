import assert from 'node:assert/strict';
import test from 'node:test';
import { resolvePostId } from '../scripts/lib/content-local-selector.mjs';

test('translated front page lookup requires a linked Polylang page', () => {
	const item = { type: 'page', selector: { type: 'page_on_front', language: 'pl' } };
	assert.equal(resolvePostId('/local', item, 'example.test', {
		readText: (directory, [command, php]) => {
			assert.equal(directory, '/local');
			assert.equal(command, 'eval');
			assert.match(php, /pll_get_post_translations/);
			assert.match(php, /'pl'/);
			return '711';
		},
	}), '711');
	assert.throws(() => resolvePostId('/local', item, 'example.test', { readText: () => '' }), /no linked Polylang front page/);
});

test('translated page path lookup matches page hierarchy and Polylang language', () => {
	const item = { type: 'page', selector: { type: 'page_path', path: '/fr/parent/bons-cadeaux/', language: 'fr' }, allowedStatuses: ['draft', 'publish'] };
	assert.equal(resolvePostId('/local', item, 'example.test', {
		readJson: () => assert.fail('pagename lookup ignores Polylang'),
		readText: (directory, [command, php]) => {
			assert.equal(directory, '/local');
			assert.equal(command, 'eval');
			assert.match(php, /\$uri = 'parent\/bons-cadeaux';/);
			assert.match(php, /\$language = 'fr';/);
			assert.match(php, /array\('draft', 'publish'\)/);
			assert.match(php, /pll_get_post_language/);
			return '726\n';
		},
	}), '726');
	for (const output of ['', '1\n2\n']) {
		assert.throws(() => resolvePostId('/local', item, 'example.test', { readText: () => output }), /expected exactly one/);
	}
});

for (const [type, selector, filter] of [
	['fair_event', { type: 'post_path', path: '/fair-events/festival-de-conexion/' }, '--name=festival-de-conexion'],
	['page', { type: 'page_path', path: '/parent/draft-page/' }, '--pagename=parent/draft-page'],
]) {
	test(`local ${selector.type} lookup explicitly includes drafts`, () => {
		const item = { type, selector, allowedStatuses: ['draft', 'publish'] };
		const readJson = (directory, args) => {
			assert.equal(directory, '/local');
			assert.ok(args.includes(`--post_type=${type}`));
			assert.ok(args.includes(filter));
			// Singular WordPress queries can omit drafts with post_status=any.
			return args.includes('--post_status=draft,publish') ? [{ ID: 1087 }] : [];
		};
		assert.equal(resolvePostId('/local', item, 'example.test', { readJson }), '1087');
	});

	test(`local ${selector.type} lookup rejects missing and ambiguous matches`, () => {
		const item = { type, selector, allowedStatuses: ['publish'] };
		for (const matches of [[], [{ ID: 1 }, { ID: 2 }]]) {
			assert.throws(() => resolvePostId('/local', item, 'example.test', {
				readJson: (directory, args) => {
					assert.ok(args.includes('--post_status=publish'));
					return matches;
				},
			}), /expected exactly one/);
		}
	});
}
