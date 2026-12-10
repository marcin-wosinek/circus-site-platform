<?php
/**
 * Title: Header (PL)
 * Slug: fusion-circus/header-pl
 * Categories: header
 * Block Types: core/template-part/header
 */

$language = 'pl';
$left_links = array(
	'Strona główna' => 'home-page',
	'Workshops' => 'events-calendar',
	'Past events' => 'past-events',
);
$submenu_label = 'Body work';
$massage_links = array(
	'Masaż Kobido' => 'kobido-massage-brussels',
	'Masaż Thai Yoga' => 'thai-yoga-massage-brussels',
	'Bony prezentowe' => 'massage-gift-vouchers',
	'Body work' => 'personalised-bodywork-brussels',
	'Relaks' => 'relax-together',
);

require get_theme_file_path( 'inc/header-navigation.php' );
