import {
	EVENT_CONNECTOR_MIN_HEIGHT_PX,
	EVENT_HILL_HEIGHT_PX,
	EVENT_LANE_MAX_STRETCH,
	STAGE_AXIS_PX,
} from "#lib/constants/index.js"

/**
 * Vertical placement of event cards: overlapping cards are stacked in lanes, and each
 * card's talon height follows the pile at its own place (see computeGroupMarkerHeights).
 */

/** What lane placement needs from an event's horizontal layout. */
type LaneDraft = {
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

/** Spacing of one pile: the step between lanes, and the gap under its lane-0 card. */
type PileSpacing = { step: number; firstGap: number }

/**
 * Spacing of one pile, measured from the top of the hill band (EVENT_HILL_HEIGHT_PX
 * above the axis, reserved for every shape): its lanes are separated by equal gaps, the
 * first one between the hill band and the lane-0 card. When the pile has room, the
 * gaps stretch to fill the height, up to EVENT_LANE_MAX_STRETCH times the natural step
 * (card height + peek gap); when it doesn't, the first gap stays a peek gap and the
 * step compresses just enough to fit, cards overlapping like a deck. Both meet at the
 * natural step, so a pile never jumps from one to the other.
 * (EVENT_LANE_MAX_STRETCH = Infinity would fill the whole height: see its comment.)
 */
function computePileSpacing(
	ceiling: number,
	maxLane: number,
	cardHeight: number,
	peekGap: number,
): PileSpacing {
	const naturalStep = cardHeight + peekGap
	const usableHeight = ceiling - STAGE_AXIS_PX - EVENT_HILL_HEIGHT_PX
	const cardCount = maxLane + 1

	// The gap that makes the pile exactly fill the usable height
	const fillGap = (usableHeight - cardCount * cardHeight) / cardCount
	if (fillGap >= peekGap) {
		const gap = Math.min(
			fillGap,
			naturalStep * EVENT_LANE_MAX_STRETCH - cardHeight,
		)
		return { step: cardHeight + gap, firstGap: gap }
	}
	if (maxLane <= 0) {
		return { step: naturalStep, firstGap: peekGap }
	}
	return {
		step: Math.max(0, (usableHeight - peekGap - cardHeight) / maxLane),
		firstGap: peekGap,
	}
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

/** Whether two collision boxes overlap (touching edges don't, as in assignLanes). */
function draftsOverlap(a: LaneDraft, b: LaneDraft): boolean {
	return (
		a.collisionLeft < b.collisionRight && b.collisionLeft < a.collisionRight
	)
}

/**
 * Height of each card's talon (its bottom above the axis) within one collision group.
 *
 * Heights start from the hill band: the gap under a lane-0 card is one of its pile's
 * gaps (see computePileSpacing). Spacing follows the pile at each card's own place, not the whole group: a group can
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
		const { step, firstGap } = computePileSpacing(
			localCeiling,
			localMaxLane,
			cardHeight,
			peekGap,
		)

		let height = EVENT_HILL_HEIGHT_PX + firstGap + cardLane * step
		// Never below a lower-lane card it overlaps (where a spaced-out cluster meets a
		// compressed pile). Lifted that way, the step shrinks to share the room left under
		// the ceiling among the lanes still above
		const localTop = localCeiling - STAGE_AXIS_PX - cardHeight
		for (const [other, otherHeight] of heights) {
			const otherDraft = drafts[other]
			if (
				otherDraft &&
				lane(other) < cardLane &&
				draftsOverlap(draft, otherDraft)
			) {
				const fitStep = (localTop - otherHeight) / (localMaxLane - lane(other))
				height = Math.max(
					height,
					otherHeight + Math.max(0, Math.min(step, fitStep)),
				)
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

/** A card an unfolded card may push: its lane draft, its own box and its bottom edge. */
export type PushableCard = LaneDraft & {
	cardLeft: number
	cardRight: number
	/** Distance from the stage floor to the card's bottom edge (px) */
	bottom: number
}

/** The unfolded card's box: its sides (viewport px) and its edges above the stage floor. */
export type UnfoldedCardBox = {
	left: number
	right: number
	bottom: number
	top: number
}

function overlapsHorizontally(
	aLeft: number,
	aRight: number,
	bLeft: number,
	bRight: number,
): boolean {
	return aLeft < bRight && bLeft < aRight
}

/**
 * Bottom edges of the cards once an unfolded card has made room for itself.
 *
 * Every card it would cover (across its unfolded width, at or above its bottom edge)
 * rises above it, `clearance.preferred` higher when the ceilings leave room, down to
 * `clearance.min`; the cards resting on a pushed card rise with it and keep
 * their spacing to it. Each card is placed from the cards just below it, so the gap
 * above the unfolded card is the same whatever else is pushed. Under a ceiling, the
 * spacing above that gap compresses like a deck. A card never moves down, and nothing
 * moves when there isn't room for even the lowest pushed card above the unfolded one.
 */
export function makeRoomForUnfoldedCard(
	cards: PushableCard[],
	unfoldedIndex: number,
	box: UnfoldedCardBox,
	clearance: { preferred: number; min: number },
	params: LaneParams,
): number[] {
	const bottoms = cards.map((card) => card.bottom)
	const covers = (card: PushableCard): boolean =>
		card.bottom >= box.bottom &&
		overlapsHorizontally(card.cardLeft, card.cardRight, box.left, box.right)

	// Candidates, bottom first: every card at or above the unfolded card's bottom edge
	const order = cards
		.map((_, index) => index)
		.filter(
			(index) =>
				index !== unfoldedIndex && (cards[index]?.bottom ?? 0) >= box.bottom,
		)
		.sort((a, b) => (cards[a]?.bottom ?? 0) - (cards[b]?.bottom ?? 0))

	const capOf = (card: PushableCard): number =>
		ceilingOver(card, params) - params.cardHeight
	const covered = order.flatMap((index) => {
		const card = cards[index]
		return card && covers(card) ? [card] : []
	})
	const lowestCap = Math.min(...covered.map(capOf))
	if (covered.length === 0 || box.top + clearance.min > lowestCap) {
		return bottoms
	}
	const floor =
		box.top +
		Math.max(clearance.min, Math.min(clearance.preferred, lowestCap - box.top))

	// Where each card would go with room enough: above the unfolded card if it covers
	// it, and keeping its spacing to every pushed card below it that it overlaps
	const wanted = new Map<number, number>()
	for (const index of order) {
		const card = cards[index]
		if (!card) continue
		let target = covers(card) ? floor : card.bottom
		for (const [other, otherWanted] of wanted) {
			const below = cards[other]
			if (
				below &&
				below.bottom < card.bottom &&
				overlapsHorizontally(
					card.cardLeft,
					card.cardRight,
					below.cardLeft,
					below.cardRight,
				)
			) {
				target = Math.max(target, otherWanted + card.bottom - below.bottom)
			}
		}
		if (target > card.bottom) wanted.set(index, target)
	}

	// Shared compression of the spacing above the floor, so each stays under its ceiling
	let squeeze = 1
	for (const [index, target] of wanted) {
		const card = cards[index]
		if (card && target > capOf(card) && target > floor) {
			squeeze = Math.min(squeeze, (capOf(card) - floor) / (target - floor))
		}
	}
	squeeze = Math.max(0, squeeze)

	for (const [index, target] of wanted) {
		const card = cards[index]
		if (!card) continue
		const compressed = Math.max(floor, floor + (target - floor) * squeeze)
		bottoms[index] = Math.max(card.bottom, Math.min(compressed, capOf(card)))
	}
	return bottoms
}
