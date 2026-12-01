import { CliError } from './cli-error.mjs';

const LANGUAGE = /^[a-z][a-z0-9_-]*$/;
const PAGE_URI = /^[a-z0-9-]+(?:\/[a-z0-9-]+)*$/;
const STATUSES = new Set(['draft', 'publish']);

// Polylang ignores `lang` in singular pagename queries and its directory
// prefix is not a parent page, so the page hierarchy and language are matched
// explicitly. Inputs are validated before they are interpolated into PHP.
export function resolveTranslatedPagePath(readText, { path, language, statuses }, siteLabel) {
	if (!LANGUAGE.test(language ?? '')) throw new CliError('Invalid page language.');
	const uri = path.replace(/^\//, '').replace(/\/$/, '').slice(language.length + 1);
	if (!path.startsWith(`/${language}/`) || !PAGE_URI.test(uri)) throw new CliError(`Invalid translated page path "${path}".`);
	if (!statuses.length || !statuses.every((status) => STATUSES.has(status))) throw new CliError('Invalid page statuses.');
	const output = readText(['eval', `
$uri = '${uri}';
$language = '${language}';
if (!function_exists('pll_get_post_language')) return;
$ids = get_posts(array('post_type' => 'page', 'post_status' => array('${statuses.join("', '")}'), 'name' => basename($uri), 'posts_per_page' => -1, 'fields' => 'ids', 'lang' => '', 'suppress_filters' => true));
foreach ($ids as $id) {
  if (get_page_uri($id) === $uri && pll_get_post_language($id) === $language) echo $id, "\\n";
}
`]);
	const ids = output.split(/\s+/).filter(Boolean);
	if (ids.length !== 1 || !/^[1-9]\d*$/.test(ids[0])) {
		throw new CliError(`${siteLabel} page path "${path}" resolved to ${ids.length} "${language}" pages; expected exactly one.`);
	}
	return ids[0];
}

export function postLanguage(readText, id) {
	if (!/^[1-9]\d*$/.test(String(id))) throw new CliError('Invalid post ID for language lookup.');
	return readText(['eval', `if (function_exists('pll_get_post_language')) echo (string) pll_get_post_language(${id});`]);
}
