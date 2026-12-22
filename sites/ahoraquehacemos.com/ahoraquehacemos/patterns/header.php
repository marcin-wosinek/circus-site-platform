<?php
/**
 * Title: Cabecera con logotipo
 * Slug: ahoraquehacemos/header
 * Categories: header
 * Block Types: core/template-part/header
 * Inserter: no
 * Description: Logo lockup linking to the front page and the main navigation, above a thin rule.
 */
?>
<!-- wp:group {"align":"wide","style":{"spacing":{"padding":{"top":"1.4rem","bottom":"1.4rem"}},"border":{"bottom":{"color":"var:preset|color|line","width":"1px"}}},"layout":{"type":"flex","flexWrap":"wrap","justifyContent":"space-between"}} -->
<div class="wp-block-group alignwide" style="border-bottom-color:var(--wp--preset--color--line);border-bottom-width:1px;padding-top:1.4rem;padding-bottom:1.4rem"><!-- wp:image {"width":"24rem","sizeSlug":"full","linkDestination":"custom","className":"site-logo"} -->
<figure class="wp-block-image size-full is-resized site-logo"><a href="<?php echo esc_url( home_url( '/' ) ); ?>"><img src="<?php echo esc_url( get_theme_file_uri( 'assets/images/logo-horizontal.png' ) ); ?>" alt="Ahora que hacemos" style="width:24rem;height:auto"/></a></figure>
<!-- /wp:image -->

<!-- wp:navigation {"overlayMenu":"never","layout":{"type":"flex","flexWrap":"wrap"},"style":{"spacing":{"blockGap":"1.15rem"}}} -->
<!-- wp:navigation-link {"label":"Sobre nosotros","url":"/#nosotros","kind":"custom"} /-->
<!-- wp:navigation-link {"label":"Contacto","url":"/#contacto","kind":"custom"} /-->
<!-- wp:social-links {"iconColor":"olive","iconColorValue":"#4A5034","className":"is-style-logos-only"} -->
<ul class="wp-block-social-links has-icon-color is-style-logos-only"><!-- wp:social-link {"url":"https://www.instagram.com/ahora_que_hacemos_eventos/","service":"instagram"} /-->

<!-- wp:social-link {"url":"https://chat.whatsapp.com/Ca1t24T5wF52gUJtvKKxtE?s=cl\u0026p=i\u0026iam=2","service":"whatsapp"} /--></ul>
<!-- /wp:social-links -->
<!-- /wp:navigation --></div>
<!-- /wp:group -->
