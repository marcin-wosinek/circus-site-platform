<?php
/** Theme assets and block styles for the frontend and block editors. */
if ( ! defined( 'ABSPATH' ) ) { exit; }
add_action( 'after_setup_theme', function () {
    add_theme_support( 'editor-styles' );
    add_editor_style( 'style.css' );
} );
add_action( 'wp_enqueue_scripts', function () {
    wp_enqueue_style( 'ahoraquehacemos', get_stylesheet_uri(), array(), wp_get_theme()->get( 'Version' ) );
} );
add_action( 'init', function () {
    register_block_style( 'core/heading', array( 'name' => 'brush', 'label' => __( 'Pincelada', 'ahoraquehacemos' ) ) );
    register_block_style( 'core/separator', array( 'name' => 'brush', 'label' => __( 'Pincelada', 'ahoraquehacemos' ) ) );
    register_block_style( 'core/paragraph', array( 'name' => 'label', 'label' => __( 'Etiqueta', 'ahoraquehacemos' ) ) );
} );
