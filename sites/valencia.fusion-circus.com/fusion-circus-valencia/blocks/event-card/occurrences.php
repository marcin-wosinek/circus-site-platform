<?php
/**
 * Occurrence lookup for the event card. Kept identical in the Fusion Circus,
 * Brussels and Valencia themes.
 *
 * These are functions rather than code in render.php because WordPress
 * includes render.php once per card, which resets its static variables.
 */
defined( 'ABSPATH' ) || exit;

/**
 * The occurrence to show for a post selected by the surrounding Query Loop.
 *
 * Past lists show the latest completed date. Everywhere else the next date
 * wins, falling back to the latest one that has already started.
 */
function fusion_circus_event_card_occurrence( $post_id ) {
	static $request_now = null;
	$request_now = $request_now ?? current_time( 'mysql' );

	$context = \FairEvents\Helpers\EventsListSeries::current_context();
	$now     = $context['now'] ?? $request_now;
	$ranges  = 'past' === ( $context['time_filter'] ?? '' )
		? array( 'completed', 'upcoming', 'started' )
		: array( 'upcoming', 'started' );

	foreach ( $ranges as $range ) {
		// Prefer the post displayed in the page's language. The original post
		// covers cards rendered for a post in another language.
		foreach ( array( true, false ) as $follow_language ) {
			$occurrences = fusion_circus_event_card_occurrences( $range, $now, $follow_language );
			if ( isset( $occurrences[ $post_id ] ) ) {
				return $occurrences[ $post_id ];
			}
		}
	}
	return null;
}

/** One occurrence per post ID for a range, resolved once per request. */
function fusion_circus_event_card_occurrences( $range, $now, $follow_language ) {
	static $cache = array();
	$key = $range . '|' . $now . '|' . (int) $follow_language;
	if ( isset( $cache[ $key ] ) ) {
		return $cache[ $key ];
	}

	// Fair Events releases without language support ignore these filters. The
	// surrounding list decides whether untranslated events are shown.
	$filters  = $follow_language ? array( 'follow_page_language' => true, 'show_untranslated' => true ) : array();
	$upcoming = 'upcoming' === $range;
	$rows     = ( new \FairEvents\Services\EventFeedProvider() )->get_occurrences( $upcoming ? $now : null, $upcoming ? null : $now, $filters );
	if ( $upcoming ) {
		$rows = \FairEvents\Helpers\EventsListSeries::upcoming( $rows, $now );
	}

	$cache[ $key ] = array();
	foreach ( $rows as $row ) {
		$id = (int) ( $row['event_id'] ?? 0 );
		// Rows are sorted by start ASC: keep the first upcoming one, and let
		// the last past one win.
		if ( ! $id || ( $upcoming && isset( $cache[ $key ][ $id ] ) ) ) {
			continue;
		}
		if ( 'completed' === $range && ! fusion_circus_event_card_has_ended( $row, $now ) ) {
			continue;
		}
		$cache[ $key ][ $id ] = $row;
	}
	return $cache[ $key ];
}

/** Whether an occurrence has ended, by Fair Events' own rules when available. */
function fusion_circus_event_card_has_ended( $row, $now ) {
	// has_ended() takes the timing array only in releases with is_upcoming();
	// before that it had a different signature.
	if ( ! empty( $row['timing'] ) && method_exists( '\FairEvents\Helpers\SessionStatus', 'is_upcoming' ) ) {
		return \FairEvents\Helpers\SessionStatus::has_ended( $row['timing'], new DateTimeImmutable( $now, wp_timezone() ) );
	}
	$end = ! empty( $row['end'] ) ? $row['end'] : ( $row['start'] ?? '' );
	if ( ! empty( $row['all_day'] ) || empty( $row['end'] ) ) {
		// Without an end time, the event lasts through its final date.
		return substr( $end, 0, 10 ) < substr( $now, 0, 10 );
	}
	return $end <= $now;
}
