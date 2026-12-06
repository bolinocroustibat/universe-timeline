import {
	NAVIGATOR_MILESTONES,
	TIME_CONSTANTS,
	TIMELINE_NAVIGATOR_THUMB_MIN_WIDTH_PX,
} from "#lib/constants/index.js"
import type { NavigatorMilestone } from "#lib/constants/navigatorMilestones.js"
import type { TimelineTick } from "#lib/types/index.js"
import { getEdgePaddingYears } from "#lib/utils/timelineViewport.js"

export interface NavigatorThumbGeometry {
	leftX: number
	width: number
	centerX: number
}

export function getTimelineTotalSpan(): number {
	return TIME_CONSTANTS.END_YEAR - TIME_CONSTANTS.START_YEAR
}

export function yearToTrackX(year: number, trackWidth: number): number {
	const totalSpan = getTimelineTotalSpan()
	if (trackWidth <= 0 || totalSpan <= 0) return 0

	return ((year - TIME_CONSTANTS.START_YEAR) / totalSpan) * trackWidth
}

export function trackXToYear(trackX: number, trackWidth: number): number {
	const totalSpan = getTimelineTotalSpan()
	if (trackWidth <= 0 || totalSpan <= 0) return TIME_CONSTANTS.START_YEAR

	return TIME_CONSTANTS.START_YEAR + (trackX / trackWidth) * totalSpan
}

/**
 * Where the navigator's frame sits for the visible window [leftEdgeYear, rightEdgeYear].
 *
 * Zoomed in, the frame is wider than the real window (`minWidthPx`). It then travels
 * along the track as the view travels along the timeline: at the far right when the
 * view reaches the present day, at the far left at the Big Bang
 * (see `thumbLeftXToLeftEdgeYear`, its inverse).
 */
export function computeNavigatorThumb(
	leftEdgeYear: number,
	rightEdgeYear: number,
	trackWidth: number,
	minWidthPx: number = TIMELINE_NAVIGATOR_THUMB_MIN_WIDTH_PX,
): NavigatorThumbGeometry {
	if (trackWidth <= 0) {
		return { leftX: 0, width: 0, centerX: 0 }
	}

	const totalSpan = getTimelineTotalSpan()
	const visibleSpan = rightEdgeYear - leftEdgeYear

	if (visibleSpan >= totalSpan * 0.999) {
		return { leftX: 0, width: trackWidth, centerX: trackWidth / 2 }
	}

	const width = Math.min(
		trackWidth,
		Math.max(minWidthPx, (visibleSpan / totalSpan) * trackWidth),
	)
	// Share of the way travelled from the Big Bang to the present day, both a margin
	// inside the screen at the ends (see getEdgePaddingYears)
	const padding = getEdgePaddingYears(visibleSpan)
	const progress = clamp01(
		(leftEdgeYear - (TIME_CONSTANTS.START_YEAR - padding)) /
			(totalSpan + 2 * padding - visibleSpan),
	)
	const leftX = progress * (trackWidth - width)

	return { leftX, width, centerX: leftX + width / 2 }
}

/**
 * Left edge of the view for a navigator frame at `thumbLeftX`: the inverse of
 * `computeNavigatorThumb`, so the frame at the end of the track shows the end of the
 * timeline even when it is wider than the real window.
 */
export function thumbLeftXToLeftEdgeYear(
	thumbLeftX: number,
	thumbWidth: number,
	trackWidth: number,
	visibleSpan: number,
): number {
	const travel = trackWidth - thumbWidth
	const progress = travel > 0 ? clamp01(thumbLeftX / travel) : 0
	const totalSpan = getTimelineTotalSpan()

	const padding = getEdgePaddingYears(visibleSpan)

	return (
		TIME_CONSTANTS.START_YEAR -
		padding +
		progress * Math.max(0, totalSpan + 2 * padding - visibleSpan)
	)
}

function clamp01(value: number): number {
	if (!Number.isFinite(value)) return 0
	return Math.min(1, Math.max(0, value))
}

export function buildNavigatorTickPositions(
	trackWidth: number,
	majorInterval: number,
	minorInterval: number,
): { major: TimelineTick[]; minor: TimelineTick[] } {
	if (trackWidth <= 0 || majorInterval <= 0 || minorInterval <= 0) {
		return { major: [], minor: [] }
	}

	const major: TimelineTick[] = []
	const minor: TimelineTick[] = []

	const startMajorTick = Math.floor(TIME_CONSTANTS.START_YEAR / majorInterval)
	const endMajorTick = Math.ceil(TIME_CONSTANTS.END_YEAR / majorInterval)

	for (let tickIndex = startMajorTick; tickIndex <= endMajorTick; tickIndex++) {
		const year = tickIndex * majorInterval
		if (year >= TIME_CONSTANTS.START_YEAR && year <= TIME_CONSTANTS.END_YEAR) {
			major.push({
				year,
				position: yearToTrackX(year, trackWidth),
			})
		}
	}

	const startMinorTick = Math.floor(TIME_CONSTANTS.START_YEAR / minorInterval)
	const endMinorTick = Math.ceil(TIME_CONSTANTS.END_YEAR / minorInterval)

	for (let tickIndex = startMinorTick; tickIndex <= endMinorTick; tickIndex++) {
		const year = tickIndex * minorInterval
		if (
			year >= TIME_CONSTANTS.START_YEAR &&
			year <= TIME_CONSTANTS.END_YEAR &&
			year % majorInterval !== 0
		) {
			minor.push({
				year,
				position: yearToTrackX(year, trackWidth),
			})
		}
	}

	return { major, minor }
}

export interface NavigatorMilestonePosition {
	milestone: NavigatorMilestone
	centerX: number
}

/** Closest two milestone icons may be on the track before one gives way (px). */
export const NAVIGATOR_MILESTONE_MIN_GAP_PX = 30

/**
 * Milestones placed on the track, in their order. On a narrow track, a milestone that
 * would come closer than NAVIGATOR_MILESTONE_MIN_GAP_PX to a more important one (lower
 * priority number) is left out, so icons never overlap.
 */
export function buildNavigatorMilestonePositions(
	trackWidth: number,
	milestones: readonly NavigatorMilestone[] = NAVIGATOR_MILESTONES,
): NavigatorMilestonePosition[] {
	if (trackWidth <= 0) return []

	const placed = milestones.map((milestone) => ({
		milestone,
		centerX: yearToTrackX(milestone.year, trackWidth),
	}))
	const kept: NavigatorMilestonePosition[] = []
	for (const position of [...placed].sort(
		(a, b) => a.milestone.priority - b.milestone.priority,
	)) {
		const overlaps = kept.some(
			(other) =>
				Math.abs(other.centerX - position.centerX) <
				NAVIGATOR_MILESTONE_MIN_GAP_PX,
		)
		if (!overlaps) kept.push(position)
	}
	return placed.filter((position) => kept.includes(position))
}
