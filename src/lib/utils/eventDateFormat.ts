import type { Event, SupportedLocales } from "#lib/types/index.js"
import { getEventBounds, isLastingEvent } from "#lib/utils/eventSpan.js"
import {
	formatDate,
	formatDateRange,
	formatUncertaintyMargin,
} from "#lib/utils/yearFormat.js"

/**
 * An event's date as its card shows it: `date`, and its margin apart (" ± …", or "").
 * A lasting event reads start – end, "≈" marking an uncertain bound; a single date
 * keeps its margin, or else its age's (the Big Bang's, shown but not drawn).
 */
export function formatEventDate(
	event: Event,
	locale: SupportedLocales,
): { date: string; margin: string } {
	if (isLastingEvent(event)) {
		const bounds = getEventBounds(event)
		return {
			date: formatDateRange({
				start: event.startDate,
				end: event.endDate,
				startApprox: !bounds.startFixed,
				endApprox: !bounds.endFixed,
				locale,
			}),
			margin: "",
		}
	}
	const halfUncertainty =
		(event.dateUncertainty || event.ageUncertainty || 0) / 2
	return {
		date: formatDate(event.date, locale),
		margin:
			halfUncertainty > 0
				? ` ± ${formatUncertaintyMargin(halfUncertainty, locale)}`
				: "",
	}
}
