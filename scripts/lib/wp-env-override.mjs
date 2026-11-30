import { relative, sep } from 'node:path';

export const TEST_ENVIRONMENT_CONSTANT = 'CIRCUS_SITE_PLATFORM_TEST_ENVIRONMENT';
export const LOCAL_URL_CONSTANT = 'CIRCUS_SITE_PLATFORM_LOCAL_URL';

// siteUrl, when given, replaces wp-env's http://localhost:<port> URL, such as
// for the LOCAL_HTTPS proxy URL. wp-env force-appends its port to WP_HOME and
// WP_SITEURL, so the URL goes through a platform constant that the
// local-site-url must-use plugin applies; WP_CONTENT_URL is resolved before
// must-use plugins load, so it is set directly.
export function createWpEnvOverride(config, siteDir, platformDir, plugins, { siteUrl } = {}) {
	const muPlugins = relative(siteDir, `${platformDir}${sep}wp-env${sep}mu-plugins`);

	return {
		plugins,
		config: {
			...(config.config ?? {}),
			...(siteUrl ? { [LOCAL_URL_CONSTANT]: siteUrl, WP_CONTENT_URL: `${siteUrl}/wp-content` } : {}),
			[TEST_ENVIRONMENT_CONSTANT]: true,
		},
		mappings: {
			...(config.mappings ?? {}),
			'wp-content/mu-plugins': muPlugins,
		},
	};
}
