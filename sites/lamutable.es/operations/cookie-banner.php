<?php
/** Apply the reviewed banner appearance with WP-CLI eval-file. */
if ( ! is_array( get_option( "pressidium_cookie_consent_settings" ) ) || "lamutable" !== get_stylesheet() ) {
    WP_CLI::error( "Expected the La Mutable theme and Pressidium settings." );
}
$option = "pressidium_cookie_consent_settings";
$settings = get_option( $option );
$settings['auto_language'] = 'document';
$settings['gui_options']['consent_modal']['layout'] = 'bar';
$settings['gui_options']['consent_modal']['position'] = 'bottom';
$palette = array_column(wp_get_global_settings(['color', 'palette', 'theme']), 'color', 'slug');
$color_groups = [
    'ink' => ['text', 'btn-primary-text', 'btn-primary-hover-bg', 'btn-secondary-text', 'block-text', 'btn-floating-icon', 'btn-floating-hover-bg'],
    'paper-2' => ['btn-secondary-bg', 'cookie-category-block-bg', 'webkit-scrollbar-bg'],
    'paper-3' => ['btn-secondary-hover-bg', 'cookie-category-block-bg-hover'],
    'rule' => ['toggle-bg-off', 'cookie-table-border'],
    'rule-2' => ['toggle-bg-readonly', 'section-border'],
    'accent' => ['btn-primary-bg', 'toggle-bg-on', 'webkit-scrollbar-bg-hover', 'btn-floating-bg'],
    'paper' => ['bg', 'btn-primary-hover-text', 'toggle-knob-bg', 'toggle-knob-icon-color', 'btn-floating-hover-icon'],
];
foreach ($color_groups as $slug => $keys) {
    foreach ($keys as $key) {
        $settings['pressidium_options']['colors'][$key] = $palette[$slug];
    }
}
$settings['pressidium_options']['colors']['overlay-bg'] = 'oklch(20% 0.015 40 / 45%)';
update_option($option, $settings);
