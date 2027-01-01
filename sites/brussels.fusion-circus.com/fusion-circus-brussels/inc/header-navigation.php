<?php
/**
 * Shared layout for the three Brussels header patterns.
 */

$home_url = function_exists( 'pll_home_url' ) ? pll_home_url( $language ) : home_url( '/' );
$logo_url = trailingslashit( wp_get_upload_dir()['baseurl'] ) . '2026/10/Fusion-Circus-Floral-Emblem.png';
$logo_id  = attachment_url_to_postid( $logo_url );
$logo_url = $logo_id ? wp_get_attachment_url( $logo_id ) : get_theme_file_uri( 'assets/images/fusion-circus-badge-inverse.png' );

$link = static function ( $label, $path ) use ( $language, $home_url ) {
	$page = get_page_by_path( $path );
	$id   = $page ? $page->ID : 0;
	if ( $id && function_exists( 'pll_get_post' ) ) {
		$id = pll_get_post( $id, $language ) ?: $id;
	}

	$url = 'home-page' === $path ? $home_url : ( $id ? get_permalink( $id ) : home_url( '/' . $path . '/' ) );
	if ( $id ) {
		return array( 'label' => $label, 'url' => $url, 'kind' => 'post-type', 'type' => 'page', 'id' => $id );
	}

	return array( 'label' => $label, 'url' => $url, 'kind' => 'custom', 'type' => 'custom' );
};

$render_links = static function ( $links ) use ( $link ) {
	foreach ( $links as $label => $path ) {
		echo '<!-- wp:navigation-link ' . serialize_block_attributes( $link( $label, $path ) ) . ' /-->';
	}
};

$render_submenu = static function () use ( $link, $render_links, $submenu_label, $massage_links ) {
	echo '<!-- wp:navigation-submenu ' . serialize_block_attributes( array( 'label' => $submenu_label, 'url' => $link( '', 'personalised-bodywork-brussels' )['url'], 'kind' => 'custom', 'type' => 'custom' ) ) . ' -->';
	$render_links( $massage_links );
	echo '<!-- /wp:navigation-submenu -->';
};

$has_language_switcher = WP_Block_Type_Registry::get_instance()->is_registered( 'polylang/navigation-language-switcher' );

/*
 * Desktop (from 782px) splits the links around the badge. Below that, style.css
 * shows the two --mobile blocks instead: the language dropdown and a single
 * menu button whose overlay holds every link.
 */
?>
<!-- wp:group {"align":"full","gradient":"flood","className":"fc-header","style":{"spacing":{"padding":{"top":"var:preset|spacing|xs","bottom":"var:preset|spacing|xs","left":"var:preset|spacing|md","right":"var:preset|spacing|md"},"blockGap":"var:preset|spacing|lg"}},"layout":{"type":"flex","flexWrap":"wrap","justifyContent":"center","verticalAlignment":"center"}} -->
<div class="wp-block-group alignfull fc-header has-flood-gradient-background has-background" style="padding-top:var(--wp--preset--spacing--xs);padding-right:var(--wp--preset--spacing--md);padding-bottom:var(--wp--preset--spacing--xs);padding-left:var(--wp--preset--spacing--md)">

	<!-- wp:navigation {"overlayMenu":"never","textColor":"accent-ink","fontFamily":"body","fontSize":"md","className":"fc-header__nav fc-header__nav--left","ariaLabel":"<?php esc_attr_e( 'Primary', 'fusion-circus' ); ?>","style":{"spacing":{"blockGap":"var:preset|spacing|sm"}},"layout":{"type":"flex","justifyContent":"right","flexWrap":"wrap"}} -->
		<?php $render_links( $left_links ); ?>

	<!-- /wp:navigation -->

	<!-- wp:image {"sizeSlug":"full","linkDestination":"custom","className":"fc-header__badge"} -->
	<figure class="wp-block-image size-full fc-header__badge"><a href="<?php echo esc_url( $home_url ); ?>"><img src="<?php echo esc_url( $logo_url ); ?>" alt="<?php esc_attr_e( 'Fusion Circus', 'fusion-circus' ); ?>"/></a></figure>
	<!-- /wp:image -->

	<!-- wp:navigation {"overlayMenu":"never","textColor":"accent-ink","fontFamily":"body","fontSize":"md","className":"fc-header__nav fc-header__nav--right","ariaLabel":"<?php esc_attr_e( 'Secondary', 'fusion-circus' ); ?>","style":{"spacing":{"blockGap":"var:preset|spacing|sm"}},"layout":{"type":"flex","justifyContent":"left","flexWrap":"wrap"}} -->
		<?php $render_submenu(); ?>

		<?php if ( $has_language_switcher ) : ?>
			<!-- wp:polylang/navigation-language-switcher {"layout":"dropdown"} /-->
		<?php endif; ?>
	<!-- /wp:navigation -->

	<?php if ( $has_language_switcher ) : ?>
	<!-- wp:navigation {"overlayMenu":"never","textColor":"accent-ink","fontFamily":"body","fontSize":"md","className":"fc-header__mobile fc-header__mobile--language","ariaLabel":"<?php esc_attr_e( 'Languages', 'fusion-circus' ); ?>","layout":{"type":"flex","justifyContent":"right","flexWrap":"nowrap"}} -->
		<!-- wp:polylang/navigation-language-switcher {"layout":"dropdown"} /-->
	<!-- /wp:navigation -->
	<?php endif; ?>

	<!-- wp:navigation {"overlayMenu":"always","textColor":"accent-ink","overlayBackgroundColor":"card","overlayTextColor":"ink","fontFamily":"body","fontSize":"lg","className":"fc-header__mobile fc-header__mobile--menu","ariaLabel":"<?php esc_attr_e( 'Primary', 'fusion-circus' ); ?>","style":{"spacing":{"blockGap":"var:preset|spacing|2xs"}},"layout":{"type":"flex","justifyContent":"left","flexWrap":"nowrap"}} -->
		<?php $render_links( $left_links ); ?>

		<?php $render_submenu(); ?>

	<!-- /wp:navigation -->

</div>
<!-- /wp:group -->
