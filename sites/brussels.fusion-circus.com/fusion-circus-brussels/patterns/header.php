<?php
/**
 * Title: Header
 * Slug: fusion-circus/header
 * Categories: header
 * Block Types: core/template-part/header
 */

$language = 'en';
$left_links = array(
	'Home' => 'home-page',
	'Workshops' => 'events-calendar',
	'Past events' => 'past-events',
);
$submenu_label = 'Massage &amp; bodywork';
$massage_links = array(
	'Kobido Massage' => 'kobido-massage-brussels',
	'Thai Yoga Massage' => 'thai-yoga-massage-brussels',
	'Gift Vouchers' => 'massage-gift-vouchers',
	'Personalised bodywork in Brussels' => 'personalised-bodywork-brussels',
	'Relax Together' => 'relax-together',
);

require get_theme_file_path( 'inc/header-navigation.php' );
