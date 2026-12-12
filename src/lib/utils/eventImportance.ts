import { EVENT_IMPORTANCE_MAX_VIEW_SPAN_YEARS } from "#lib/constants/index.js"
import type { Event } from "#lib/types/index.js"

/** Whether an event is drawn when the screen spans `viewportYearSpan` years. */
export function isEventShownAtViewSpan(
	event: Event,
	viewportYearSpan: number,
): boolean {
	return (
		viewportYearSpan <= EVENT_IMPORTANCE_MAX_VIEW_SPAN_YEARS[event.importance]
	)
}
