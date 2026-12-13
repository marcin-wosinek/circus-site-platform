<?php
/**
 * Title: Header (FR)
 * Slug: fusion-circus/header-fr
 * Categories: header
 * Block Types: core/template-part/header
 */

$language = 'fr';
$left_links = array(
	'Accueil' => 'home-page',
	'Ateliers' => 'events-calendar',
	'Événements passés' => 'past-events',
);
$submenu_label = 'Massages et soins corporels personnalisés à Bruxelles';
$massage_links = array(
	'Massage Kobido' => 'kobido-massage-brussels',
	'Massage thaï yoga contemporain à Bruxelles' => 'thai-yoga-massage-brussels',
	'Bons cadeaux' => 'massage-gift-vouchers',
	'Massages et soins corporels personnalisés à Bruxelles' => 'personalised-bodywork-brussels',
	'Se détendre ensemble' => 'relax-together',
);

require get_theme_file_path( 'inc/header-navigation.php' );
