<?php
/**
 * Title: Banda de contacto
 * Slug: ahoraquehacemos/contact
 * Categories: ahoraquehacemos, call-to-action
 * Keywords: contacto, contact
 * Description: Full-width sand band with a heading, short text and the round logo, anchored at #contacto.
 */
?>
<!-- wp:group {"anchor":"contacto","align":"full","className":"aqh-contact","style":{"spacing":{"padding":{"top":"var:preset|spacing|large","bottom":"var:preset|spacing|large"},"margin":{"top":"0","bottom":"0"}}},"backgroundColor":"sand","layout":{"type":"constrained"}} -->
<div id="contacto" class="wp-block-group alignfull aqh-contact has-sand-background-color has-background" style="margin-top:0;margin-bottom:0;padding-top:var(--wp--preset--spacing--large);padding-bottom:var(--wp--preset--spacing--large)"><!-- wp:columns {"verticalAlignment":"center","isStackedOnMobile":false,"align":"wide","style":{"spacing":{"blockGap":{"left":"4rem"}}}} -->
<div class="wp-block-columns alignwide are-vertically-aligned-center is-not-stacked-on-mobile"><!-- wp:column {"verticalAlignment":"center","width":"45.45%","style":{"spacing":{"blockGap":"1rem"}}} -->
<div class="wp-block-column is-vertically-aligned-center" style="flex-basis:45.45%"><!-- wp:heading -->
<h2 class="wp-block-heading">Contacto</h2>
<!-- /wp:heading -->

<!-- wp:paragraph -->
<p>Si tienes preguntas sobre el proyecto o quieres proponernos algo, escríbenos.</p>
<!-- /wp:paragraph -->

<!-- wp:paragraph {"style":{"typography":{"fontWeight":"650"}}} -->
<p style="font-weight:650"><a href="mailto:info@ahoraquehacemos.com">info@ahoraquehacemos.com</a></p>
<!-- /wp:paragraph --></div>
<!-- /wp:column -->

<!-- wp:column {"verticalAlignment":"center","width":"54.55%"} -->
<div class="wp-block-column is-vertically-aligned-center" style="flex-basis:54.55%"><!-- wp:image {"width":"12rem","sizeSlug":"full","linkDestination":"none","align":"right","className":"is-style-rounded"} -->
<figure class="wp-block-image alignright size-full is-resized is-style-rounded"><img src="<?php echo esc_url( get_theme_file_uri( 'assets/images/logo-symbol.png' ) ); ?>" alt="Ahora que hacemos, referencia provisional de identidad" style="width:12rem;height:auto"/></figure>
<!-- /wp:image --></div>
<!-- /wp:column --></div>
<!-- /wp:columns --></div>
<!-- /wp:group -->
