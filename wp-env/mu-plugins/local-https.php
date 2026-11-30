<?php
/**
 * Plugin Name: Circus Site Platform — Local HTTPS
 * Description: Serves local wp-env sites behind the Caddy HTTPS proxy (npm run https:proxy, LOCAL_HTTPS=1).
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

if ( ! defined( 'CIRCUS_SITE_PLATFORM_TEST_ENVIRONMENT' ) || true !== CIRCUS_SITE_PLATFORM_TEST_ENVIRONMENT ) {
	return;
}

// The proxy terminates TLS; let is_ssl(), redirects and secure cookies see it.
if ( isset( $_SERVER['HTTP_X_FORWARDED_PROTO'] ) && 'https' === $_SERVER['HTTP_X_FORWARDED_PROTO'] ) {
	$_SERVER['HTTPS'] = 'on';
}

// wp-env force-appends its port to WP_HOME and WP_SITEURL, so the proxy URL
// arrives in a platform constant and replaces those constants' option filters.
if ( defined( 'CIRCUS_SITE_PLATFORM_LOCAL_URL' ) && is_string( CIRCUS_SITE_PLATFORM_LOCAL_URL ) && '' !== CIRCUS_SITE_PLATFORM_LOCAL_URL ) {
	remove_filter( 'option_home', '_config_wp_home' );
	remove_filter( 'option_siteurl', '_config_wp_siteurl' );
	$circus_site_platform_local_url = static function () {
		return untrailingslashit( CIRCUS_SITE_PLATFORM_LOCAL_URL );
	};
	add_filter( 'option_home', $circus_site_platform_local_url, 1 );
	add_filter( 'option_siteurl', $circus_site_platform_local_url, 1 );
}
