import {
	EVENT_CONNECTOR_MIN_HEIGHT_PX,
	EVENT_HILL_HEIGHT_PX,
	EVENT_LANE_MAX_STRETCH,
	STAGE_AXIS_PX,
} from "#lib/constants/index.js"
import type { EventShape } from "#lib/utils/eventLayout.js"

/**
 * Vertical placement of event cards: overlapping cards are stacked in lanes, and each
 * card's talon height follows the pile at its own place (see computeGroupMarkerHeights).
 */

/** What lane placement needs from an event's horizontal layout. */
type LaneDraft = {
	shape: EventShape
	collisionLeft: number
	collisionRight: number
}

/**
 * Ceilings are heights above the stage floor (the axis included) that a pile may reach:
 * the full stage in the open, less where the geological periods band hangs above.
 */
export type LaneParams = {
	/** Highest a pile may reach where nothing hangs above it (px) */
	openCeiling: number
	/** Highest a pile may reach under the geological periods band (px) */
	ceilingUnderPeriods: number
	/** Where the periods band starts (viewport px): a card reaching past it is under it */
	periodsStartX: number
	cardHeight: number
	peekGap: number
}

/** The ceiling over one card: lower as soon as part of it is under the periods band. */
function ceilingOver(draft: LaneDraft, params: LaneParams): number {
	return draft.collisionRight > params.periodsStartX
		? params.ceilingUnderPeriods
		: params.openCeiling
}

/**
 * Lane and talon height of every event: lanes are assigned per collision group, and
 * heights follow each card's local pile.
 */
export function placeEventsInLanes(
	drafts: LaneDraft[],
	params: LaneParams,
): {
	laneByIndex: Map<number, number>
	markerHeightByIndex: Map<number, number>
} {
	const laneByIndex = new Map<number, number>()
	const markerHeightByIndex = new Map<number, number>()

	for (const groupIndices of findCollisionGroups(drafts)) {
		const groupLanes = assignLanesForGroup(drafts, groupIndices)
		const heights = computeGroupMarkerHeights(
			drafts,
			groupIndices,
			groupLanes,
			params,
		)

		for (const index of groupIndices) {
			laneByIndex.set(index, groupLanes.get(index) ?? 0)
			markerHeightByIndex.set(
				index,
				heights.get(index) ?? EVENT_CONNECTOR_MIN_HEIGHT_PX,
			)
		}
	}

	return { laneByIndex, markerHeightByIndex }
}

/**
 * Greedy lane assignment for a single collision group.
 * Events are processed left-to-right; each event reuses the first lane whose
 * previous occupant ends at or before its own left edge.
 */
function assignLanes(drafts: LaneDraft[]): number[] {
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
 * Lane step within one pile. When the pile fits, the step stretches to use the free
 * height, up to EVENT_LANE_MAX_STRETCH times the natural step (card height + peek gap);
 * when it doesn't, it compresses just enough to fit, cards overlapping like a deck.
 * (EVENT_LANE_MAX_STRETCH = Infinity would fill the whole height: see its comment.)
 */
function computeLaneStep(
	ceiling: number,
	maxLane: number,
	cardHeight: number,
	peekGap: number,
	minBottomOffset = STAGE_AXIS_PX,
	minConnectorHeight = EVENT_CONNECTOR_MIN_HEIGHT_PX,
): number {
	const naturalLaneStep = cardHeight + peekGap
	const usableZoneHeight = Math.max(
		0,
		ceiling - minBottomOffset - minConnectorHeight,
	)

	if (usableZoneHeight <= 0 || maxLane <= 0) {
		return naturalLaneStep
	}

	// The step that makes the pile exactly fill the usable height
	const fillStep = Math.max(0, (usableZoneHeight - cardHeight) / maxLane)
	if (fillStep >= naturalLaneStep) {
		return Math.min(fillStep, naturalLaneStep * EVENT_LANE_MAX_STRETCH)
	}
	return fillStep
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
function findCollisionGroups(drafts: LaneDraft[]): number[][] {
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
	drafts: LaneDraft[],
	groupIndices: number[],
): Map<number, number> {
	const groupDrafts: LaneDraft[] = []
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
export function isRestingInterval(shape: EventShape, lane: number): boolean {
	return lane === 0 && shape === "interval"
}

/** Whether two collision boxes overlap (touching edges don't, as in assignLanes). */
function draftsOverlap(a: LaneDraft, b: LaneDraft): boolean {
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
 * the cards it directly overlaps, under the lowest ceiling among them), then a bottom-up
 * pass keeps every card above the lower-lane cards it overlaps, and the result is capped
 * to the card's own ceiling.
 */
function computeGroupMarkerHeights(
	drafts: LaneDraft[],
	groupIndices: number[],
	laneByIndex: Map<number, number>,
	params: LaneParams,
): Map<number, number> {
	const { cardHeight, peekGap } = params
	const lane = (index: number): number => laneByIndex.get(index) ?? 0

	// Bottom lanes first, so each card can be placed above those it overlaps
	const ordered = [...groupIndices].sort((a, b) => lane(a) - lane(b))
	const heights = new Map<number, number>()

	for (const index of ordered) {
		const draft = drafts[index]
		if (!draft) continue
		const cardLane = lane(index)

		// An interval (card spanning its duration) in the bottom lane rests on top of
		// its hill, lone or not, so its fixed/uncertain bounds always show.
		if (isRestingInterval(draft.shape, cardLane)) {
			heights.set(index, EVENT_HILL_HEIGHT_PX)
			continue
		}

		// The local pile: the cards it overlaps, spaced to fit under the lowest ceiling
		const ownCeiling = ceilingOver(draft, params)
		let localMaxLane = cardLane
		let localCeiling = ownCeiling
		for (const other of groupIndices) {
			const otherDraft = drafts[other]
			if (otherDraft && draftsOverlap(draft, otherDraft)) {
				localMaxLane = Math.max(localMaxLane, lane(other))
				localCeiling = Math.min(localCeiling, ceilingOver(otherDraft, params))
			}
		}
		const step = computeLaneStep(
			localCeiling,
			localMaxLane,
			cardHeight,
			peekGap,
			STAGE_AXIS_PX,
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

		const maxHeight = Math.max(
			EVENT_CONNECTOR_MIN_HEIGHT_PX,
			ownCeiling - STAGE_AXIS_PX - cardHeight,
		)
		heights.set(index, Math.min(height, maxHeight))
	}

	return heights
}
