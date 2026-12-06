<?php
/**
 * Title: La Mutable · Eventos pasados
 * Slug: lamutable/past-events
 * Categories: fair-events
 * Inserter: no
 *
 * Display layout for the fair-events/events-list block, chosen in its
 * "Display Pattern" setting. The block's picker lists only patterns in the
 * `fair-events` category, so keep that category. The block supplies the
 * past-event filter, ordering, and Polylang language; this pattern only lays
 * out compact rows: thumbnail beside title and date, two columns on desktop.
 * Events without a featured image fall back to their first content image
 * (functions.php); events with no image at all render as title-and-date rows.
 */
?>
<!-- wp:query {"query":{"perPage":6,"pages":0,"offset":0,"postType":"fair_event","order":"desc","orderBy":"date","author":"","search":"","exclude":[],"sticky":"","inherit":false},"className":"past-events"} -->
<div class="wp-block-query past-events">
	<!-- wp:post-template {"style":{"spacing":{"blockGap":"var:preset|spacing|md"}},"layout":{"type":"grid","columnCount":2,"minimumColumnWidth":"18rem"}} -->
		<!-- wp:post-featured-image {"isLink":true,"aspectRatio":"4/3","sizeSlug":"medium","className":"past-events__image"} /-->

		<!-- wp:post-title {"level":3,"isLink":true,"className":"past-events__title","style":{"spacing":{"margin":{"top":"0","bottom":"0"}}},"fontSize":"base"} /-->

		<!-- wp:fair-events/event-dates {"className":"past-events__date"} /-->
	<!-- /wp:post-template -->
</div>
<!-- /wp:query -->
