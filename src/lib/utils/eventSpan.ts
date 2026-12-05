import type { Event, LastingEvent } from "#lib/types/index.js"

export type EventDateRange = {
	start: number
	end: number
	center: number
}

/**
 * Where an event lies in time, bound by bound.
 *
 * - extent: the whole span the event may cover, uncertainties included
 * - core: the part it covers for sure (empty, collapsed on the centre, when the two
 *   bounds' uncertainties overlap — e.g. a single date with a ± margin)
 * - a bound is fixed when its uncertainty is 0
 */
export type EventBounds = {
	extentStart: number
	extentEnd: number
	coreStart: number
	coreEnd: number
	/** Most probable date: the date itself, or the middle of a lasting event */
	center: number
	startFixed: boolean
	endFixed: boolean
}

function positiveOrZero(value: number | null | undefined): number {
	return value != null && value > 0 ? value : 0
}

export function isLastingEvent(event: Event): event is LastingEvent {
	return event.startDate != null
}

/** When the event happens, or starts if it lasts (used to order events in time). */
export function getEventStart(event: Event): number {
	return isLastingEvent(event) ? event.startDate : event.date
}

export function getEventBounds(event: Event): EventBounds {
	let start: number
	let end: number
	let startUncertainty: number
	let endUncertainty: number
	if (isLastingEvent(event)) {
		start = event.startDate
		end = event.endDate
		startUncertainty = positiveOrZero(event.startUncertainty)
		endUncertainty = positiveOrZero(event.endUncertainty)
	} else {
		// A single date has one margin, shared by both bounds
		start = event.date
		end = event.date
		startUncertainty = positiveOrZero(event.dateUncertainty)
		endUncertainty = startUncertainty
	}

	let coreStart = start + startUncertainty / 2
	let coreEnd = end - endUncertainty / 2
	if (coreStart > coreEnd) {
		const middle = (coreStart + coreEnd) / 2
		coreStart = middle
		coreEnd = middle
	}

	return {
		extentStart: start - startUncertainty / 2,
		extentEnd: end + endUncertainty / 2,
		coreStart,
		coreEnd,
		center: (start + end) / 2,
		startFixed: startUncertainty === 0,
		endFixed: endUncertainty === 0,
	}
}

export function getEventDateRange(event: Event): EventDateRange {
	const bounds = getEventBounds(event)

	return {
		start: bounds.extentStart,
		end: bounds.extentEnd,
		center: bounds.center,
	}
}

export function isEventRangeVisible(
	range: EventDateRange,
	leftEdgeYear: number,
	rightEdgeYear: number,
): boolean {
	return range.end >= leftEdgeYear && range.start <= rightEdgeYear
}

export function getEventSpanWidthPx(
	range: EventDateRange,
	yearsPerPixel: number,
): number {
	if (yearsPerPixel <= 0) {
		return 0
	}

	return (range.end - range.start) / yearsPerPixel
}
