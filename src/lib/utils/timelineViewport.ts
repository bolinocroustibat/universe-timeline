import {
	FLIGHT_FIT_RATIO,
	TIME_CONSTANTS,
	TIMELINE_EDGE_PADDING_RATIO,
	ZOOM_SCALES,
} from "#lib/constants/index.js"
import type { EventDateRange } from "#lib/utils/eventSpan.js"

/**
 * The zoom level whose span is closest to `viewportYearSpan`, on a log scale: while a
 * zoom is animated, the span lies between two levels, and the axis takes the
 * graduations of the nearer one.
 */
export function getNearestZoomLevel(viewportYearSpan: number): number {
	let nearest = ZOOM_SCALES[0]
	let nearestDistance = Number.POSITIVE_INFINITY
	for (const scale of ZOOM_SCALES) {
		const distance = Math.abs(
			Math.log(scale.viewportYearSpan / Math.max(1, viewportYearSpan)),
		)
		if (distance < nearestDistance) {
			nearest = scale
			nearestDistance = distance
		}
	}
	return nearest.level
}

/**
 * The span shown `t` of the way (0 to 1) from `from` to `to`, on a log scale: each
 * frame of a zoom animation scales the view by the same factor, as a zoom should.
 */
export function interpolateYearSpan(
	from: number,
	to: number,
	t: number,
): number {
	if (from <= 0 || to <= 0) return to
	return from * (to / from) ** t
}

/** Years of margin kept before the start and after the present, for a visible span. */
export function getEdgePaddingYears(viewportYearSpan: number): number {
	return Math.max(0, viewportYearSpan) * TIMELINE_EDGE_PADDING_RATIO
}

/** Lowest left-edge offset: the start of the timeline, a margin inside the screen. */
export function getMinLeftEdgeOffset(viewportYearSpan: number): number {
	return -getEdgePaddingYears(viewportYearSpan)
}

/** Highest left-edge offset: the present day, a margin inside the screen. */
export function getMaxLeftEdgeOffset(viewportYearSpan: number): number {
	return Math.max(
		getMinLeftEdgeOffset(viewportYearSpan),
		TIME_CONSTANTS.END_YEAR -
			TIME_CONSTANTS.START_YEAR -
			viewportYearSpan +
			getEdgePaddingYears(viewportYearSpan),
	)
}

export function clampLeftEdgeOffset(
	offset: number,
	viewportYearSpan: number,
): number {
	const minOffset = getMinLeftEdgeOffset(viewportYearSpan)

	// Guard against NaN/Infinity (e.g. a zoom computed with a zero-width viewport),
	// which would otherwise propagate to every position and freeze the timeline.
	if (!Number.isFinite(offset)) {
		return Number.isFinite(minOffset) ? minOffset : 0
	}

	if (viewportYearSpan <= 0) {
		return Math.max(0, offset)
	}

	const maxOffset = getMaxLeftEdgeOffset(viewportYearSpan)

	if (offset < minOffset) return minOffset
	if (offset > maxOffset) return maxOffset
	return offset
}

/** Below this share of the visible span, a gap left to pan is a rounding error. */
const PAN_TOLERANCE_RATIO = 1e-9

export function canPanEarlier(
	leftEdgeYearOffset: number,
	viewportYearSpan: number,
): boolean {
	return (
		leftEdgeYearOffset - getMinLeftEdgeOffset(viewportYearSpan) >
		viewportYearSpan * PAN_TOLERANCE_RATIO
	)
}

export function canPanLater(
	leftEdgeYearOffset: number,
	viewportYearSpan: number,
): boolean {
	return (
		getMaxLeftEdgeOffset(viewportYearSpan) - leftEdgeYearOffset >
		viewportYearSpan * PAN_TOLERANCE_RATIO
	)
}

/**
 * Left-edge offset that puts `year` at `screenFraction` of the screen's width (0 the
 * left edge, 0.5 the centre), clamped to the timeline. Zooming around the pointer keeps
 * its year under it this way. Independent of the screen width: a zoom level spans a
 * fixed number of years.
 */
export function getAnchoredLeftEdgeOffset(
	year: number,
	screenFraction: number,
	viewportYearSpan: number,
): number {
	return clampLeftEdgeOffset(
		year - TIME_CONSTANTS.START_YEAR - viewportYearSpan * screenFraction,
		viewportYearSpan,
	)
}

/** Left-edge offset that puts `centerYear` at the centre of the screen, clamped. */
export function getCenteredLeftEdgeOffset(
	centerYear: number,
	viewportYearSpan: number,
): number {
	return getAnchoredLeftEdgeOffset(centerYear, 0.5, viewportYearSpan)
}

/**
 * The deepest zoom level at which an event's dates, margins included, take at most
 * FLIGHT_FIT_RATIO of the screen: where a flight to it lands. A level rather than a
 * free span, so the view lands on graduations the zoom buttons know.
 */
export function getFitZoomLevel(range: EventDateRange): number {
	const extent = Math.max(0, range.end - range.start)
	let level = ZOOM_SCALES[0].level
	for (const scale of ZOOM_SCALES) {
		if (scale.viewportYearSpan * FLIGHT_FIT_RATIO < extent) break
		level = scale.level
	}
	return level
}
