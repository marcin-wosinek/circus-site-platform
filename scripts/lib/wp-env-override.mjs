import { relative, sep } from 'node:path';

export const TEST_ENVIRONMENT_CONSTANT = 'CIRCUS_SITE_PLATFORM_TEST_ENVIRONMENT';

export function createWpEnvOverride(config, siteDir, platformDir, plugins) {
	const muPlugins = relative(siteDir, `${platformDir}${sep}wp-env${sep}mu-plugins`);

	return {
		plugins,
		config: {
			...(config.config ?? {}),
			[TEST_ENVIRONMENT_CONSTANT]: true,
		},
		mappings: {
			...(config.mappings ?? {}),
			'wp-content/mu-plugins': muPlugins,
		},
	};
}
