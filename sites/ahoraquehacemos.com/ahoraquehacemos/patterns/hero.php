<?php
/**
 * Title: Portada con logotipo
 * Slug: ahoraquehacemos/hero
 * Categories: banner
 * Inserter: no
 * Description: Logo lockup, headline, supporting line and link to upcoming encounters.
 */
$ahoraquehacemos_logo = esc_url( get_theme_file_uri( 'assets/images/logo-lockup.jpg' ) );
?>
<!-- wp:group {"align":"wide","className":"site-hero","layout":{"type":"constrained","contentSize":"40rem"}} -->
<div class="wp-block-group alignwide site-hero">
<!-- wp:image {"width":"26rem","sizeSlug":"full","linkDestination":"none","align":"center","className":"site-hero__logo"} -->
<figure class="wp-block-image aligncenter size-full is-resized site-hero__logo"><img src="<?php echo $ahoraquehacemos_logo; ?>" alt="Ahora que hacemos. Encuentros que sanan. Eventos para volver a sentirte parte." width="1254" height="1254" style="width:26rem" fetchpriority="high"/></figure>
<!-- /wp:image -->
<!-- wp:heading {"level":1,"textAlign":"center"} --><h1 class="wp-block-heading has-text-align-center">Un rato para compartir</h1><!-- /wp:heading -->
<!-- wp:paragraph {"align":"center","fontSize":"lead"} --><p class="has-text-align-center has-lead-font-size">Ven a hacer algo en común y a conocer a quienes se suman. Puedes venir por tu cuenta.</p><!-- /wp:paragraph -->
<!-- wp:buttons {"layout":{"type":"flex","justifyContent":"center"}} --><div class="wp-block-buttons"><!-- wp:button --><div class="wp-block-button"><a class="wp-block-button__link wp-element-button" href="#encuentros">Ver próximos encuentros</a></div><!-- /wp:button --></div><!-- /wp:buttons -->
</div>
<!-- /wp:group -->
