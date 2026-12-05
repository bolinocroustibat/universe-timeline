import {
	EVENT_CARD_MIN_BOTTOM_OFFSET_PX,
	EVENT_HILL_HEIGHT_PX,
} from "#lib/constants/index.js"
import { buildEventHillPath } from "#lib/utils/eventHill.js"
import type { EventHill, EventShape } from "#lib/utils/eventLayout.js"

/**
 * What links an event card to the time axis, in layout pixels: the talon line, the
 * hill under its date margin, the stroke joining them near the viewport edges, and the
 * card-side details that follow the talon (text alignment, open sides).
 */

/** Height of the time axis above the events zone floor (px). */
const AXIS_PX = EVENT_CARD_MIN_BOTTOM_OFFSET_PX

/**
 * Part of a hill drawn beyond each viewport side (px): a hill can be far wider than
 * the screen, so only its visible part (plus this margin) is drawn.
 */
const HILL_VIEW_MARGIN_PX = 40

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
	const left = Math.max(hill.x0, -HILL_VIEW_MARGIN_PX)
	const right = Math.min(hill.x1, viewportWidth + HILL_VIEW_MARGIN_PX)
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
 * Talon lengths for a card whose bottom edge is at `cardBottom` above the zone floor:
 * from the axis (a point's talon), and from the top of the hill (a hanging card's line,
 * 0 when it rests on its hill).
 */
export function getTalonHeights(cardBottom: number): {
	fromAxis: number
	fromHill: number
} {
	return {
		fromAxis: Math.max(0, cardBottom - AXIS_PX),
		fromHill: Math.max(0, cardBottom - AXIS_PX - EVENT_HILL_HEIGHT_PX),
	}
}

/**
 * Horizontal stroke joining a talon to its card when the talon doesn't end under it,
 * at the height of the card's bottom edge. The talon itself always stays at the true
 * date; this happens near the viewport edges, where the card is kept on screen (folded
 * flush with the edge, unfolded a margin away from it) while the date is beside it or
 * off-screen. Off-screen, the stroke runs from the card to the viewport edge, towards
 * the date.
 *
 * @returns the stroke's left and right x, or null when the talon meets the card
 */
export function getTalonElbow({
	talonX,
	talonWidth,
	cardX,
	cardWidth,
	viewportWidth,
}: {
	talonX: number
	talonWidth: number
	cardX: number
	cardWidth: number
	viewportWidth: number
}): { x0: number; x1: number } | null {
	const half = talonWidth / 2
	const cardRight = cardX + cardWidth

	let x0: number
	let x1: number
	if (talonX + half <= cardX) {
		x0 = Math.max(0, talonX - half)
		x1 = cardX
	} else if (talonX - half >= cardRight) {
		x0 = cardRight
		x1 = Math.min(viewportWidth, talonX + half)
	} else {
		return null
	}

	return x1 - x0 >= 1 ? { x0, x1 } : null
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
