import { EVENT_IMPORTANCE_MAX_VIEW_SPAN_YEARS } from "#lib/constants/index.js"
import type { Event } from "#lib/types/index.js"

/**
 * Whether an event is drawn when the screen spans `viewportYearSpan` years: always for
 * tier 1 or an event without a tier, else once the view is as narrow as its tier's
 * threshold.
 */
export function isEventShownAtViewSpan(
	event: Event,
	viewportYearSpan: number,
): boolean {
	if (event.importance === undefined) return true
	return (
		viewportYearSpan <= EVENT_IMPORTANCE_MAX_VIEW_SPAN_YEARS[event.importance]
	)
}
