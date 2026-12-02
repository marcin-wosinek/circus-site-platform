<?php
/**
 * Title: Portada con imagen en arco
 * Slug: ahoraquehacemos/hero
 * Categories: ahoraquehacemos, banner
 * Keywords: portada, hero, arco
 * Viewport Width: 1280
 * Description: Two columns: large heading, introduction and button beside an arched photo with a caption.
 */
?>
<!-- wp:columns {"verticalAlignment":"center","align":"wide","style":{"spacing":{"padding":{"top":"var:preset|spacing|x-large","bottom":"var:preset|spacing|x-large"},"blockGap":{"left":"var:preset|spacing|medium"},"margin":{"top":"0","bottom":"0"}}}} -->
<div class="wp-block-columns alignwide are-vertically-aligned-center" style="margin-top:0;margin-bottom:0;padding-top:var(--wp--preset--spacing--x-large);padding-bottom:var(--wp--preset--spacing--x-large)"><!-- wp:column {"verticalAlignment":"center"} -->
<div class="wp-block-column is-vertically-aligned-center"><!-- wp:heading {"level":1} -->
<h1 class="wp-block-heading">Encontrarnos en movimiento.</h1>
<!-- /wp:heading -->

<!-- wp:paragraph {"fontSize":"lead"} -->
<p class="has-lead-font-size">En Ahora que hacemos conectamos personas a través del yoga, la danza y el movimiento, en contacto con la naturaleza. Creamos espacios para compartir y acompañar procesos de cambio y bienestar.</p>
<!-- /wp:paragraph -->

<!-- wp:buttons -->
<div class="wp-block-buttons"><!-- wp:button -->
<div class="wp-block-button"><a class="wp-block-button__link wp-element-button" href="#contacto">Contacto</a></div>
<!-- /wp:button --></div>
<!-- /wp:buttons --></div>
<!-- /wp:column -->

<!-- wp:column {"verticalAlignment":"center"} -->
<div class="wp-block-column is-vertically-aligned-center"><!-- wp:image {"aspectRatio":"1.1","scale":"cover","sizeSlug":"full","linkDestination":"none","className":"is-style-arch"} -->
<figure class="wp-block-image size-full is-style-arch"><img src="<?php echo esc_url( get_theme_file_uri( 'assets/images/movimiento.jpg' ) ); ?>" alt="Un grupo comparte una práctica de movimiento al aire libre" style="aspect-ratio:1.1;object-fit:cover"/><figcaption class="wp-element-caption">Imagen ilustrativa</figcaption></figure>
<!-- /wp:image --></div>
<!-- /wp:column --></div>
<!-- /wp:columns -->
