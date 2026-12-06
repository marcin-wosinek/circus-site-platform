<?php
/**
 * Title: Tarjeta de evento
 * Slug: lamutable/event-tile
 * Categories: featured
 * Description: Una imagen y un título para destacar un evento.
 *
 * Group with the `event-tile` block style (styles/event-tile.json): cream
 * panel, hairline rule, artwork above a linked title. Remove the image when an
 * event has no artwork; the panel still reads as a tile.
 */
?>
<!-- wp:group {"className":"is-style-event-tile","layout":{"type":"default"}} -->
<div class="wp-block-group is-style-event-tile">
	<!-- wp:image {"aspectRatio":"4/3","scale":"cover","sizeSlug":"large"} -->
	<figure class="wp-block-image size-large"><img alt="" style="aspect-ratio:4/3;object-fit:cover"/></figure>
	<!-- /wp:image -->

	<!-- wp:heading {"level":3} -->
	<h3 class="wp-block-heading"><?php esc_html_e( 'Nombre del evento', 'lamutable' ); ?></h3>
	<!-- /wp:heading -->
</div>
<!-- /wp:group -->
