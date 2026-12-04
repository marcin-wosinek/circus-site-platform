<?php
/**
 * Inercias child theme.
 *
 * Loads style.css in the front end and block editor canvas, and per-block
 * stylesheets only when their block renders.
 */

add_action(
	'enqueue_block_assets',
	function () {
		wp_enqueue_style(
			'inercias-style',
			get_stylesheet_uri(),
			array(),
			wp_get_theme()->get( 'Version' )
		);
	}
);

add_action(
	'init',
	function () {
		foreach ( array( 'details', 'navigation' ) as $block ) {
			wp_enqueue_block_style(
				"core/{$block}",
				array(
					'handle' => "inercias-core-{$block}",
					'src'    => get_theme_file_uri( "assets/css/blocks/core-{$block}.css" ),
					'path'   => get_theme_file_path( "assets/css/blocks/core-{$block}.css" ),
					'ver'    => wp_get_theme()->get( 'Version' ),
				)
			);
		}
	}
);
