<?php
/**
 * Plugin Name: Circus Site Platform — Test Environment Badge
 * Description: Shows a persistent "Test environment" badge in the admin of managed local wp-env sites.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

if ( ! defined( 'CIRCUS_SITE_PLATFORM_TEST_ENVIRONMENT' ) || true !== CIRCUS_SITE_PLATFORM_TEST_ENVIRONMENT ) {
	return;
}

add_action(
	'admin_enqueue_scripts',
	static function () {
		wp_register_style( 'circus-site-platform-test-environment-badge', false, array(), '1.0.0' );
		wp_enqueue_style( 'circus-site-platform-test-environment-badge' );
		wp_add_inline_style(
			'circus-site-platform-test-environment-badge',
			'#circus-site-platform-test-environment-badge{position:fixed;left:50%;bottom:0;transform:translateX(-50%);z-index:999999;'
			. 'margin:0;padding:2px 10px;border:2px solid #fff;border-bottom:0;border-radius:4px 4px 0 0;'
			. 'background:#b32d2e;color:#fff;font:600 12px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;'
			. 'letter-spacing:.04em;text-transform:uppercase;white-space:nowrap;pointer-events:none;user-select:none}'
			. '@media print{#circus-site-platform-test-environment-badge{display:none}}'
		);
	}
);

add_action(
	'in_admin_header',
	static function () {
		printf(
			'<div id="circus-site-platform-test-environment-badge" role="note">%s</div>',
			esc_html__( 'Test environment', 'circus-site-platform' )
		);
	}
);
