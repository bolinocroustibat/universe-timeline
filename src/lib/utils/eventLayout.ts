import {
	EVENT_CARD_HEIGHT,
	EVENT_CARD_MIN_BOTTOM_OFFSET_PX,
	EVENT_CARD_WIDTH,
	EVENT_CONNECTOR_MIN_HEIGHT_PX,
	EVENT_HILL_MIN_WIDTH_PX,
	EVENT_LANE_PEEK_GAP_PX,
	EVENT_Z_INDEX_BASE,
	EVENT_Z_INDEX_MAX_DEFAULT,
} from "#lib/constants/index.js"
import type { Event } from "#lib/types/index.js"
import { isRestingInterval, placeEventsInLanes } from "#lib/utils/eventLanes.js"
import {
	getEventBounds,
	getEventDateRange,
	getEventSpanWidthPx,
} from "#lib/utils/eventSpan.js"
import {
	getClampedSpanPosition,
	snapLayoutX,
	yearToLayoutX,
} from "#lib/utils/spanPosition.js"

export function computeEventZIndexBase(lane: number): number {
	return Math.min(EVENT_Z_INDEX_BASE + lane, EVENT_Z_INDEX_MAX_DEFAULT)
}

/**
 * How an event is drawn at the current zoom:
 * - point: no visible margin (under EVENT_HILL_MIN_WIDTH_PX), a single talon line
 * - range: a hill narrower than the card, which hangs above it on a talon
 * - interval: a hill at least as wide as the card, which spans it (and rests on it in
 *   the bottom lane)
 */
export type EventShape = "point" | "range" | "interval"

/**
 * The hill drawn on the axis under an event's date margin, in layout pixels (not
 * clamped to the viewport). `coreX0..coreX1` is the part the event surely covers;
 * a fixed bound is drawn as a wall, an uncertain one as a slope.
 */
export type EventHill = {
	x0: number
	x1: number
	coreX0: number
	coreX1: number
	startFixed: boolean
	endFixed: boolean
}

export type EventLayout = {
	event: Event
	shape: EventShape
	anchor: { x: number; width: number; centerX: number }
	dateMarkerX: number
	card: { x: number; width: number }
	collisionLeft: number
	collisionRight: number
	lane: number
	bottom: number
	markerHeight: number
	/** Hill under the event's margin; null when narrower than EVENT_HILL_MIN_WIDTH_PX */
	hill: EventHill | null
	/** Interval at the bottom of its lanes (lone or not): the card rests on top of its hill. */
	resting: boolean
	zIndexBase: number
}

type BuildEventLayoutsParams = {
	events: Event[]
	leftEdgeYear: number
	rightEdgeYear: number
	yearsPerPixel: number
	viewportWidth: number
	zoneHeight: number
	cardWidth?: number
	cardHeight?: number
	peekGap?: number
}

export type EventLayoutDraft = Omit<
	EventLayout,
	"lane" | "bottom" | "markerHeight" | "resting" | "zIndexBase"
>

export function getEventCardXPosition({
	centerX,
	viewportWidth,
	cardWidth = EVENT_CARD_WIDTH,
	screenPadding = 0,
}: {
	centerX: number
	viewportWidth: number
	cardWidth?: number
	screenPadding?: number
}): number {
	let cardX = centerX - cardWidth / 2

	if (cardX < screenPadding) {
		cardX = screenPadding
	}

	if (cardX + cardWidth > viewportWidth - screenPadding) {
		cardX = viewportWidth - cardWidth - screenPadding
	}

	return cardX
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

function buildEventLayoutDraft(
	event: Event,
	params: BuildEventLayoutsParams,
): EventLayoutDraft {
	const {
		leftEdgeYear,
		rightEdgeYear,
		yearsPerPixel,
		viewportWidth,
		cardWidth = EVENT_CARD_WIDTH,
	} = params

	const range = getEventDateRange(event)
	const spanWidthPx = getEventSpanWidthPx(range, yearsPerPixel)

	const bounds = getEventBounds(event)
	const toX = (year: number): number =>
		yearToLayoutX(year, leftEdgeYear, yearsPerPixel)
	const hill: EventHill | null =
		spanWidthPx >= EVENT_HILL_MIN_WIDTH_PX
			? {
					x0: toX(bounds.extentStart),
					x1: toX(bounds.extentEnd),
					coreX0: toX(bounds.coreStart),
					coreX1: toX(bounds.coreEnd),
					startFixed: bounds.startFixed,
					endFixed: bounds.endFixed,
				}
			: null

	const clampedSpan = getClampedSpanPosition({
		start: range.start,
		end: range.end,
		leftEdgeYear,
		rightEdgeYear,
		yearsPerPixel,
	})

	const dateMarkerX = yearToLayoutX(range.center, leftEdgeYear, yearsPerPixel)
	const snappedDateX = snapLayoutX(dateMarkerX)

	const anchor: EventLayout["anchor"] =
		spanWidthPx < 1
			? {
					x: snappedDateX,
					width: 1,
					centerX: snappedDateX,
				}
			: {
					x: clampedSpan.x,
					width: Math.max(1, clampedSpan.width),
					centerX: clampedSpan.centerX,
				}

	const cardX = getEventCardXPosition({
		centerX: dateMarkerX,
		viewportWidth,
		cardWidth,
	})

	const shape: EventShape =
		hill === null ? "point" : anchor.width >= cardWidth ? "interval" : "range"
	const card =
		shape === "interval"
			? { x: anchor.x, width: anchor.width }
			: { x: cardX, width: cardWidth }

	return {
		event,
		shape,
		anchor,
		dateMarkerX,
		card,
		hill,
		collisionLeft: Math.min(anchor.x, card.x),
		collisionRight: Math.max(anchor.x + anchor.width, card.x + card.width),
	}
}

/**
 * Build final layouts in three stages:
 * 1. Horizontal geometry + collision boxes per event
 * 2. Lane assignment and vertical spacing (eventLanes.ts)
 */
export function buildEventLayouts(
	params: BuildEventLayoutsParams,
): EventLayout[] {
	const {
		events,
		zoneHeight,
		cardHeight = EVENT_CARD_HEIGHT,
		peekGap = EVENT_LANE_PEEK_GAP_PX,
	} = params

	if (events.length === 0 || zoneHeight <= 0) {
		return []
	}

	const drafts = events.map((event) => buildEventLayoutDraft(event, params))
	const { laneByIndex, markerHeightByIndex } = placeEventsInLanes(drafts, {
		zoneHeight,
		cardHeight,
		peekGap,
	})

	return drafts.map((draft, index) => {
		const lane = laneByIndex.get(index) ?? 0
		const markerHeight =
			markerHeightByIndex.get(index) ?? EVENT_CONNECTOR_MIN_HEIGHT_PX
		// Every event hangs on a talon above its date, except an interval resting on its hill
		const resting = isRestingInterval(draft.shape, lane)
		const bottom = EVENT_CARD_MIN_BOTTOM_OFFSET_PX + markerHeight

		return {
			...draft,
			lane,
			bottom,
			markerHeight,
			resting,
			zIndexBase: computeEventZIndexBase(lane),
		}
	})
}
