import {
	PERIODS_BAND_HEIGHT_RATIO,
	STAGE_AXIS_PX,
	STAGE_GAP_PX,
	TIMELINE_AXIS_BOTTOM_PX,
} from "#lib/constants/index.js"

/**
 * Vertical split of the stage (see PERIODS_BAND_HEIGHT_RATIO): the geological periods
 * band hangs at its top from the first period onwards, and event piles reach the whole
 * stage height elsewhere, or stop STAGE_GAP_PX under the band.
 */
export type TimelineStage = {
	/** Distance from the bottom of the content area to the stage floor (px) */
	bottom: number
	/** Height of the stage, above its floor (px) */
	height: number
	/** Height of the geological periods band; 0 when periods are hidden (px) */
	periodsBandHeight: number
	/** Highest an event pile may reach where nothing hangs above it (px) */
	openCeiling: number
	/** Highest an event pile may reach under the periods band (px) */
	ceilingUnderPeriods: number
	/** Where the periods band starts (viewport px); +∞ when periods are hidden */
	periodsStartX: number
}

export function computeTimelineStage({
	contentHeight,
	periodsStartYear,
	leftEdgeYear,
	yearsPerPixel,
}: {
	contentHeight: number
	/** Start of the earliest geological period; null when periods are hidden */
	periodsStartYear: number | null
	leftEdgeYear: number
	yearsPerPixel: number
}): TimelineStage {
	// The stage stops just under the time axis, so talons end exactly on it
	const bottom = TIMELINE_AXIS_BOTTOM_PX - STAGE_AXIS_PX
	const height = Math.max(0, contentHeight - bottom - STAGE_GAP_PX)

	if (periodsStartYear === null || yearsPerPixel <= 0) {
		return {
			bottom,
			height,
			periodsBandHeight: 0,
			openCeiling: height,
			ceilingUnderPeriods: height,
			periodsStartX: Number.POSITIVE_INFINITY,
		}
	}

	const periodsBandHeight = height * PERIODS_BAND_HEIGHT_RATIO
	return {
		bottom,
		height,
		periodsBandHeight,
		openCeiling: height,
		ceilingUnderPeriods: Math.max(0, height - periodsBandHeight - STAGE_GAP_PX),
		periodsStartX: (periodsStartYear - leftEdgeYear) / yearsPerPixel,
	}
}
