import {
	EVENT_HILL_HEIGHT_PX,
	EVENT_HILL_HIT_Z_INDEX_MAX,
	EVENT_HILL_HIT_Z_INDEX_MIN,
	EVENT_HILL_VIEW_MARGIN_PX,
	EVENTS_ZONE_AXIS_PX,
} from "#lib/constants/index.js"
import { buildEventHillPath } from "#lib/utils/eventHill.js"
import type { EventHill, EventShape } from "#lib/utils/eventLayout.js"

/**
 * What links an event card to the time axis, in layout pixels: the talon line, the
 * hill under its date margin, and the card-side details that follow the talon (text
 * alignment, open sides). The talon always ends inside its card (see clampCardToViewport).
 */

/** Visible part of a hill: its box on screen, and its path in its own coordinates. */
export type VisibleHill = {
	left: number
	width: number
	/** Shift of the path, drawn from the hill's own left edge, into the box */
	offsetX: number
	path: string
}

export function getVisibleHill(
	hill: EventHill | null,
	viewportWidth: number,
): VisibleHill | null {
	if (!hill) return null
	const left = Math.max(hill.x0, -EVENT_HILL_VIEW_MARGIN_PX)
	const right = Math.min(hill.x1, viewportWidth + EVENT_HILL_VIEW_MARGIN_PX)
	if (right <= left) return null

	return {
		left,
		width: right - left,
		offsetX: hill.x0 - left,
		path: buildEventHillPath({
			width: hill.x1 - hill.x0,
			height: EVENT_HILL_HEIGHT_PX,
			coreLeft: hill.coreX0 - hill.x0,
			coreRight: hill.coreX1 - hill.x0,
			startFixed: hill.startFixed,
			endFixed: hill.endFixed,
		}),
	}
}

/**
 * Stacking of a hill's click area: the narrower the hill, the higher, so a small
 * margin drawn over a wide one can still be clicked (the wide one catches the rest).
 * Between EVENT_HILL_HIT_Z_INDEX_MIN and _MAX, below talons and cards.
 */
export function getHillHitZIndex(hillWidth: number): number {
	const range = EVENT_HILL_HIT_Z_INDEX_MAX - EVENT_HILL_HIT_Z_INDEX_MIN
	// 4 steps per doubling of the width: an 8px hill sits 12 above a 1px one
	const steps = Math.round(Math.log2(Math.max(1, hillWidth)) * 4)
	return EVENT_HILL_HIT_Z_INDEX_MAX - Math.min(range, steps)
}

/**
 * Talon lengths for a card whose bottom edge is at `cardBottom` above the zone floor:
 * from the axis (a point's talon), and from the top of the hill (a hanging card's line,
 * 0 when it rests on its hill).
 */
export function getTalonHeights(cardBottom: number): {
	fromAxis: number
	fromHill: number
} {
	return {
		fromAxis: Math.max(0, cardBottom - EVENTS_ZONE_AXIS_PX),
		fromHill: Math.max(
			0,
			cardBottom - EVENTS_ZONE_AXIS_PX - EVENT_HILL_HEIGHT_PX,
		),
	}
}

/**
 * Card text follows the talon: left-aligned when it hangs near the card's left edge,
 * right-aligned near its right edge, centred otherwise. An unfolded card or an interval
 * (spanning its margin) reads from the left.
 */
export function getCardTextAlign({
	talonX,
	cardX,
	cardWidth,
	shape,
	expanded,
}: {
	talonX: number
	cardX: number
	cardWidth: number
	shape: EventShape
	expanded: boolean
}): "left" | "center" | "right" {
	if (expanded || shape === "interval") return "left"
	const ratio = (talonX - cardX) / Math.max(1, cardWidth)
	if (ratio < 0.3) return "left"
	if (ratio > 0.7) return "right"
	return "center"
}

/** Sides of a margin cut by the viewport edges, drawn open (dashed) on an interval. */
export function getClippedSides(
	anchor: { x: number; width: number },
	viewportWidth: number,
): { left: boolean; right: boolean } {
	return {
		left: anchor.x <= 0.5,
		right: anchor.x + anchor.width >= viewportWidth - 0.5,
	}
}
