import {
	EVENT_CARD_MIN_BOTTOM_OFFSET_PX,
	EVENT_HILL_HEIGHT_PX,
	EVENT_HILL_MIN_WIDTH_PX,
} from "#lib/constants/index.js"
import type { Event } from "#lib/types/index.js"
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

export const EVENT_CARD_WIDTH = 200
/** Event card height: one title line + one date line. Matches EventCard. */
export const EVENT_CARD_HEIGHT = 50
/**
 * Gap between stacked cards of overlapping events when there is room: each card stays
 * whole, and the talons of the cards above show in the gaps. When the pile doesn't fit
 * the available height, computeLaneStep shrinks the step until the cards overlap like
 * a deck, just as much as needed.
 */
export const EVENT_LANE_PEEK_GAP_PX = 8
/**
 * Minimum talon length under a lane-0 card. In a pile, the band it leaves under the
 * cards is where each talon is seen reaching its date; for points and ranges, the talon
 * is what locates the date under a 200px card. An interval in the bottom lane rests on
 * its hill instead (EVENT_HILL_HEIGHT_PX).
 */
export const EVENT_CONNECTOR_MIN_HEIGHT_PX = 44
export const EVENT_CARD_SCREEN_PADDING = 0
export const EVENT_Z_INDEX_BASE = 980
export const EVENT_Z_INDEX_HOVERED = 999
export const EVENT_Z_INDEX_SELECTED = 1000
/** Default z-index ceiling — keeps selected cards above any deep stack. */
export const EVENT_Z_INDEX_MAX_DEFAULT = EVENT_Z_INDEX_HOVERED - 1

export function computeEventZIndexBase(lane: number): number {
	return Math.min(EVENT_Z_INDEX_BASE + lane, EVENT_Z_INDEX_MAX_DEFAULT)
}

export type EventDisplayTier = "point" | "range"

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
	tier: EventDisplayTier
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

type EventLayoutDraft = Omit<
	EventLayout,
	"lane" | "bottom" | "markerHeight" | "resting" | "zIndexBase"
>

export function getEventCardXPosition({
	centerX,
	viewportWidth,
	cardWidth = EVENT_CARD_WIDTH,
	screenPadding = EVENT_CARD_SCREEN_PADDING,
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

/** An interval: a range at least as wide as the card, which then spans the whole duration. */
function isSpanningRange(
	tier: EventDisplayTier,
	anchorWidth: number,
	cardWidth: number,
): boolean {
	return tier === "range" && anchorWidth >= cardWidth
}

function resolveEventDisplayTier(spanWidthPx: number): EventDisplayTier {
	return spanWidthPx < 1 ? "point" : "range"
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
	const tier = resolveEventDisplayTier(spanWidthPx)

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
		tier === "point"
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

	const cardSpansEvent = isSpanningRange(tier, anchor.width, cardWidth)
	const card = cardSpansEvent
		? { x: anchor.x, width: anchor.width }
		: { x: cardX, width: cardWidth }

	return {
		event,
		tier,
		anchor,
		dateMarkerX,
		card,
		hill,
		collisionLeft: Math.min(anchor.x, card.x),
		collisionRight: Math.max(anchor.x + anchor.width, card.x + card.width),
	}
}

/**
 * Greedy lane assignment for a single collision group.
 * Events are processed left-to-right; each event reuses the first lane whose
 * previous occupant ends at or before its own left edge.
 */
function assignLanes(drafts: EventLayoutDraft[]): number[] {
	if (drafts.length === 0) {
		return []
	}

	const sorted = drafts
		.map((draft, index) => ({ draft, index }))
		.sort((a, b) => a.draft.collisionLeft - b.draft.collisionLeft)

	const laneRights: number[] = []
	const laneByIndex = new Map<number, number>()

	for (const { draft, index } of sorted) {
		let assignedLane = -1

		for (let lane = 0; lane < laneRights.length; lane++) {
			if (draft.collisionLeft >= laneRights[lane]) {
				assignedLane = lane
				laneRights[lane] = draft.collisionRight
				break
			}
		}

		if (assignedLane === -1) {
			assignedLane = laneRights.length
			laneRights.push(draft.collisionRight)
		}

		laneByIndex.set(index, assignedLane)
	}

	return drafts.map((_, index) => laneByIndex.get(index) ?? 0)
}

/**
 * Lane step within one collision group. Uses the natural card height + peek gap
 * when the group fits; compresses only when this group's stack exceeds zone height.
 */
function computeLaneStep(
	zoneHeight: number,
	maxLane: number,
	cardHeight: number,
	peekGap: number,
	minBottomOffset = EVENT_CARD_MIN_BOTTOM_OFFSET_PX,
	minConnectorHeight = EVENT_CONNECTOR_MIN_HEIGHT_PX,
): number {
	const naturalLaneStep = cardHeight + peekGap
	const usableZoneHeight = Math.max(
		0,
		zoneHeight - minBottomOffset - minConnectorHeight,
	)

	if (usableZoneHeight <= 0 || maxLane <= 0) {
		return naturalLaneStep
	}

	const requiredHeight = maxLane * naturalLaneStep + cardHeight
	if (requiredHeight <= usableZoneHeight) {
		return naturalLaneStep
	}

	return Math.max(0, (usableZoneHeight - cardHeight) / maxLane)
}

/**
 * Partition event indices into collision groups (connected components).
 *
 * Two events belong to the same group when their horizontal footprints overlap,
 * directly or through a chain (A overlaps B, B overlaps C → one group).
 *
 * Groups are independent for vertical layout: a deep stack on the right must not
 * compress spacing for unrelated cards on the left.
 */
function findCollisionGroups(drafts: EventLayoutDraft[]): number[][] {
	const sortedIndices = drafts
		.map((_, index) => index)
		.sort((a, b) => {
			const draftA = drafts[a]
			const draftB = drafts[b]
			if (!draftA || !draftB) return 0
			return draftA.collisionLeft - draftB.collisionLeft
		})

	const groups: number[][] = []
	let currentGroup: number[] = []
	let groupRight = -Infinity

	for (const index of sortedIndices) {
		const draft = drafts[index]
		if (!draft) continue

		// Strict `<`: touching edges (left === previous right) stay in separate groups,
		// matching assignLanes which treats that as non-overlapping.
		if (currentGroup.length === 0 || draft.collisionLeft < groupRight) {
			currentGroup.push(index)
			groupRight = Math.max(groupRight, draft.collisionRight)
			continue
		}

		groups.push(currentGroup)
		currentGroup = [index]
		groupRight = draft.collisionRight
	}

	if (currentGroup.length > 0) {
		groups.push(currentGroup)
	}

	return groups
}

/** Assign lane numbers within one collision group (each group starts at lane 0). */
function assignLanesForGroup(
	drafts: EventLayoutDraft[],
	groupIndices: number[],
): Map<number, number> {
	const groupDrafts: EventLayoutDraft[] = []
	const validIndices: number[] = []

	for (const index of groupIndices) {
		const draft = drafts[index]
		if (!draft) continue
		groupDrafts.push(draft)
		validIndices.push(index)
	}

	const groupLanes = assignLanes(groupDrafts)
	const laneByIndex = new Map<number, number>()

	validIndices.forEach((index, groupPosition) => {
		laneByIndex.set(index, groupLanes[groupPosition] ?? 0)
	})

	return laneByIndex
}

/** An interval (card spanning its duration) in the bottom lane rests on its hill. */
function isRestingInterval(
	draft: EventLayoutDraft,
	lane: number,
	cardWidth: number,
): boolean {
	return (
		lane === 0 &&
		draft.hill !== null &&
		isSpanningRange(draft.tier, draft.anchor.width, cardWidth)
	)
}

/** Whether two collision boxes overlap (touching edges don't, as in assignLanes). */
function draftsOverlap(a: EventLayoutDraft, b: EventLayoutDraft): boolean {
	return (
		a.collisionLeft < b.collisionRight && b.collisionLeft < a.collisionRight
	)
}

/**
 * Height of each card's talon (its bottom above the axis) within one collision group.
 *
 * Spacing follows the pile at each card's own place, not the whole group: a group can
 * chain a small cluster to a deep pile far away, and only the deep pile must be
 * compressed. Each card gets the lane step its local pile needs (the highest lane among
 * the cards it directly overlaps), then a bottom-up pass keeps every card above the
 * lower-lane cards it overlaps, and the result is capped to the zone.
 */
function computeGroupMarkerHeights(
	drafts: EventLayoutDraft[],
	groupIndices: number[],
	laneByIndex: Map<number, number>,
	params: {
		zoneHeight: number
		cardWidth: number
		cardHeight: number
		peekGap: number
	},
): Map<number, number> {
	const { zoneHeight, cardWidth, cardHeight, peekGap } = params
	const lane = (index: number): number => laneByIndex.get(index) ?? 0
	const maxHeight = Math.max(
		EVENT_CONNECTOR_MIN_HEIGHT_PX,
		zoneHeight - EVENT_CARD_MIN_BOTTOM_OFFSET_PX - cardHeight,
	)

	// Bottom lanes first, so each card can be placed above those it overlaps
	const ordered = [...groupIndices].sort((a, b) => lane(a) - lane(b))
	const heights = new Map<number, number>()

	for (const index of ordered) {
		const draft = drafts[index]
		if (!draft) continue
		const cardLane = lane(index)

		// An interval (card spanning its duration) in the bottom lane rests on top of
		// its hill, lone or not, so its fixed/uncertain bounds always show.
		if (isRestingInterval(draft, cardLane, cardWidth)) {
			heights.set(index, EVENT_HILL_HEIGHT_PX)
			continue
		}

		let localMaxLane = cardLane
		for (const other of groupIndices) {
			const otherDraft = drafts[other]
			if (otherDraft && draftsOverlap(draft, otherDraft)) {
				localMaxLane = Math.max(localMaxLane, lane(other))
			}
		}
		const step = computeLaneStep(
			zoneHeight,
			localMaxLane,
			cardHeight,
			peekGap,
			EVENT_CARD_MIN_BOTTOM_OFFSET_PX,
			EVENT_CONNECTOR_MIN_HEIGHT_PX,
		)

		let height = EVENT_CONNECTOR_MIN_HEIGHT_PX + cardLane * step
		// Never below a lower-lane card it overlaps (where a spaced-out cluster meets a
		// compressed pile)
		for (const [other, otherHeight] of heights) {
			const otherDraft = drafts[other]
			if (
				otherDraft &&
				lane(other) < cardLane &&
				draftsOverlap(draft, otherDraft)
			) {
				height = Math.max(height, otherHeight + step)
			}
		}

		heights.set(index, Math.min(height, maxHeight))
	}

	return heights
}

/**
 * Build final layouts in three stages:
 * 1. Horizontal geometry + collision boxes per event
 * 2. Lane assignment partitioned by collision group
 * 3. Vertical spacing from each card's local pile (computeGroupMarkerHeights)
 */
export function buildEventLayouts(
	params: BuildEventLayoutsParams,
): EventLayout[] {
	const {
		events,
		zoneHeight,
		cardWidth = EVENT_CARD_WIDTH,
		cardHeight = EVENT_CARD_HEIGHT,
		peekGap = EVENT_LANE_PEEK_GAP_PX,
	} = params

	if (events.length === 0 || zoneHeight <= 0) {
		return []
	}

	const drafts = events.map((event) => buildEventLayoutDraft(event, params))
	const collisionGroups = findCollisionGroups(drafts)

	const laneByIndex = new Map<number, number>()
	const markerHeightByIndex = new Map<number, number>()

	for (const groupIndices of collisionGroups) {
		const groupLanes = assignLanesForGroup(drafts, groupIndices)
		const heights = computeGroupMarkerHeights(
			drafts,
			groupIndices,
			groupLanes,
			{
				zoneHeight,
				cardWidth,
				cardHeight,
				peekGap,
			},
		)

		for (const index of groupIndices) {
			laneByIndex.set(index, groupLanes.get(index) ?? 0)
			markerHeightByIndex.set(
				index,
				heights.get(index) ?? EVENT_CONNECTOR_MIN_HEIGHT_PX,
			)
		}
	}

	return drafts.map((draft, index) => {
		const lane = laneByIndex.get(index) ?? 0
		const markerHeight =
			markerHeightByIndex.get(index) ?? EVENT_CONNECTOR_MIN_HEIGHT_PX
		// Every event hangs on a talon above its date, except an interval resting on its hill
		const resting = isRestingInterval(draft, lane, cardWidth)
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
