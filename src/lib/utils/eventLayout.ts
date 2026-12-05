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
 * is what locates the date under a 200px card. Only a lone interval (whose card already
 * spans its duration) sits on the axis without one.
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
	/** Lone interval: the card sits on the axis, with no talon. */
	grounded: boolean
	/** Interval at the bottom of a group: the card rests on top of its hill. */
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
	"lane" | "bottom" | "markerHeight" | "grounded" | "resting" | "zIndexBase"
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

function computeGroupLaneStep(
	groupIndices: number[],
	laneByIndex: Map<number, number>,
	zoneHeight: number,
	cardHeight: number,
	peekGap: number,
	minConnectorHeight: number,
): number {
	const maxLane = Math.max(
		0,
		...groupIndices.map((index) => laneByIndex.get(index) ?? 0),
	)

	return computeLaneStep(
		zoneHeight,
		maxLane,
		cardHeight,
		peekGap,
		EVENT_CARD_MIN_BOTTOM_OFFSET_PX,
		minConnectorHeight,
	)
}

/**
 * Build final layouts in three stages:
 * 1. Horizontal geometry + collision boxes per event
 * 2. Lane assignment partitioned by collision group
 * 3. Vertical spacing computed independently per group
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
	const laneStepByIndex = new Map<number, number>()
	const groupSizeByIndex = new Map<number, number>()

	for (const groupIndices of collisionGroups) {
		const groupLanes = assignLanesForGroup(drafts, groupIndices)
		const laneStep = computeGroupLaneStep(
			groupIndices,
			groupLanes,
			zoneHeight,
			cardHeight,
			peekGap,
			EVENT_CONNECTOR_MIN_HEIGHT_PX,
		)

		for (const index of groupIndices) {
			laneByIndex.set(index, groupLanes.get(index) ?? 0)
			laneStepByIndex.set(index, laneStep)
			groupSizeByIndex.set(index, groupIndices.length)
		}
	}

	return drafts.map((draft, index) => {
		const lane = laneByIndex.get(index) ?? 0
		const laneStep =
			laneStepByIndex.get(index) ??
			computeLaneStep(zoneHeight, 0, cardHeight, peekGap)
		// A lone interval sits on the axis: its card already spans the duration.
		// Every other event hangs on a talon down to the axis.
		const grounded =
			isSpanningRange(draft.tier, draft.anchor.width, cardWidth) &&
			groupSizeByIndex.get(index) === 1
		// An interval at the bottom of a group rests on top of its hill
		const resting =
			!grounded &&
			lane === 0 &&
			draft.hill !== null &&
			isSpanningRange(draft.tier, draft.anchor.width, cardWidth)
		const markerHeight = grounded
			? 0
			: resting
				? EVENT_HILL_HEIGHT_PX
				: EVENT_CONNECTOR_MIN_HEIGHT_PX + lane * laneStep
		const bottom = EVENT_CARD_MIN_BOTTOM_OFFSET_PX + markerHeight

		return {
			...draft,
			lane,
			bottom,
			markerHeight,
			grounded,
			resting,
			zIndexBase: computeEventZIndexBase(lane),
		}
	})
}
