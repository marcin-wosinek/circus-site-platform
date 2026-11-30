import { CliError } from './cli-error.mjs';

export function resolveTranslatedFrontPage(readText, language, siteLabel) {
	if (typeof language !== 'string' || !/^[a-z][a-z0-9_-]*$/.test(language)) {
		throw new CliError('Invalid front-page language.');
	}
	const id = readText(['eval', `
$front = (int) get_option('page_on_front');
$language = '${language}';
if (get_option('show_on_front') !== 'page' || !$front || !function_exists('pll_get_post_translations')) return;
$translations = pll_get_post_translations($front);
$post = get_post($translations[$language] ?? 0);
if ($post && !empty($translations[$language]) && $post->post_type === 'page' && $post->post_status !== 'trash' && pll_get_post_language($post->ID) === $language) echo $post->ID;
`]);
	if (!/^[1-9]\d*$/.test(id)) {
		throw new CliError(`${siteLabel} has no linked Polylang front page for "${language}".`);
	}
	return id;
}
