import { describe, expect, test } from "bun:test"
import {
	EVENT_CARD_MIN_BOTTOM_OFFSET_PX,
	EVENT_HILL_HEIGHT_PX,
	EVENT_HILL_MIN_WIDTH_PX,
} from "#lib/constants/index.js"
import type { LastingEvent, PointEvent } from "#lib/types/index.js"
import {
	buildEventLayouts,
	EVENT_CARD_HEIGHT,
	EVENT_CARD_WIDTH,
	EVENT_CONNECTOR_MIN_HEIGHT_PX,
	EVENT_LANE_PEEK_GAP_PX,
	EVENT_Z_INDEX_MAX_DEFAULT,
	EVENT_Z_INDEX_SELECTED,
	type EventLayout,
	getEventCardXPosition,
	getTalonElbow,
} from "#lib/utils/eventLayout.js"
import { getClampedSpanPosition } from "#lib/utils/spanPosition.js"

describe("getClampedSpanPosition", () => {
	test("clamps span to viewport edges", () => {
		const position = getClampedSpanPosition({
			start: 0,
			end: 1000,
			leftEdgeYear: 100,
			rightEdgeYear: 500,
			yearsPerPixel: 1,
		})

		expect(position.startX).toBe(-100)
		expect(position.endX).toBe(900)
		expect(position.x).toBe(0)
		expect(position.width).toBe(400)
		expect(position.centerX).toBe(200)
	})
})

describe("getEventCardXPosition", () => {
	test("centers card on marker when there is room", () => {
		expect(
			getEventCardXPosition({
				centerX: 500,
				viewportWidth: 1000,
			}),
		).toBe(400)
	})

	test("clamps card to viewport edges", () => {
		expect(
			getEventCardXPosition({
				centerX: 50,
				viewportWidth: 1000,
			}),
		).toBe(0)

		expect(
			getEventCardXPosition({
				centerX: 980,
				viewportWidth: 1000,
			}),
		).toBe(800)
	})
})

function createEvent(overrides: Partial<PointEvent> = {}): PointEvent {
	return {
		id: 1,
		parentPeriodId: null,
		date: 1000,
		dateUncertainty: null,
		name: { en: "Event", fr: "Événement" },
		description: { en: "Description", fr: "Description" },
		image: "",
		...overrides,
	}
}

function lasting(
	startDate: number,
	startUncertainty: number | null,
	endDate: number,
	endUncertainty: number | null,
): LastingEvent {
	return {
		id: 1,
		parentPeriodId: null,
		startDate,
		startUncertainty,
		endDate,
		endUncertainty,
		name: { en: "", fr: "" },
		description: { en: "", fr: "" },
		image: "",
	}
}

describe("buildEventLayouts", () => {
	const baseParams = {
		leftEdgeYear: 0,
		rightEdgeYear: 10_000,
		yearsPerPixel: 10,
		viewportWidth: 1000,
		zoneHeight: 300,
	}

	test("uses point tier when uncertainty span is below 1px", () => {
		const layouts = buildEventLayouts({
			events: [createEvent({ dateUncertainty: 5 })],
			...baseParams,
		})

		expect(layouts).toHaveLength(1)
		expect(layouts[0]?.tier).toBe("point")
		expect(layouts[0]?.anchor.width).toBe(1)
	})

	test("uses range tier when span is at least 1px but narrower than card width", () => {
		const layouts = buildEventLayouts({
			events: [createEvent({ date: 5000, dateUncertainty: 1000 })],
			...baseParams,
		})

		expect(layouts[0]?.tier).toBe("range")
		expect(layouts[0]?.card.width).toBe(EVENT_CARD_WIDTH)
		expect(layouts[0]?.anchor.width).toBeGreaterThanOrEqual(1)
		expect(layouts[0]?.anchor.width).toBeLessThan(EVENT_CARD_WIDTH)
		expect(layouts[0]?.markerHeight).toBe(EVENT_CONNECTOR_MIN_HEIGHT_PX)
	})

	test("rests a lone interval on top of its hill, its card spanning the duration", () => {
		const layouts = buildEventLayouts({
			events: [createEvent({ date: 5000, dateUncertainty: 5000 })],
			...baseParams,
		})

		expect(layouts[0]?.tier).toBe("range")
		expect(layouts[0]?.anchor.width).toBeGreaterThan(EVENT_CARD_WIDTH)
		expect(layouts[0]?.card.width).toBe(layouts[0]?.anchor.width)
		expect(layouts[0]?.card.x).toBe(layouts[0]?.anchor.x)
		expect(layouts[0]?.hill).not.toBeNull()
		expect(layouts[0]?.resting).toBe(true)
		expect(layouts[0]?.markerHeight).toBe(EVENT_HILL_HEIGHT_PX)
		expect(layouts[0]?.bottom).toBe(
			EVENT_CARD_MIN_BOTTOM_OFFSET_PX + EVENT_HILL_HEIGHT_PX,
		)
	})

	test("rests an interval exactly as wide as the card on its hill", () => {
		// 2000 years at 10 years/px = 200px = EVENT_CARD_WIDTH
		const layouts = buildEventLayouts({
			events: [createEvent({ date: 5000, dateUncertainty: 2000 })],
			...baseParams,
		})

		expect(layouts[0]?.anchor.width).toBe(EVENT_CARD_WIDTH)
		expect(layouts[0]?.resting).toBe(true)
	})

	test("rests a lane-0 interval that overlaps another event on top of its hill", () => {
		const layouts = buildEventLayouts({
			events: [
				createEvent({ id: 1, date: 5000, dateUncertainty: 5000 }),
				createEvent({ id: 2, date: 5000 }),
			],
			...baseParams,
		})

		const interval = layouts[0]
		expect(interval?.card.width).toBeGreaterThan(EVENT_CARD_WIDTH)
		expect(interval?.lane).toBe(0)
		expect(interval?.resting).toBe(true)
		expect(interval?.markerHeight).toBe(EVENT_HILL_HEIGHT_PX)
	})

	test("gives no hill to a margin narrower than the minimum width", () => {
		// 50 years at 10 years/px = 5px < EVENT_HILL_MIN_WIDTH_PX
		const layouts = buildEventLayouts({
			events: [createEvent({ date: 5000, dateUncertainty: 50 })],
			...baseParams,
		})
		expect(layouts[0]?.anchor.width).toBeLessThan(EVENT_HILL_MIN_WIDTH_PX)
		expect(layouts[0]?.hill).toBeNull()
	})

	test("maps a margin's hill to layout pixels, with a bell for a single date", () => {
		// 5000 ± 500 at 10 years/px: x 450..550, no certain core (centred at 500)
		const layouts = buildEventLayouts({
			events: [createEvent({ date: 5000, dateUncertainty: 1000 })],
			...baseParams,
		})
		expect(layouts[0]?.hill).toEqual({
			x0: 450,
			x1: 550,
			coreX0: 500,
			coreX1: 500,
			startFixed: false,
			endFixed: false,
		})
	})

	test("a lasting event with a fixed start gets a wall and a plateau", () => {
		const layouts = buildEventLayouts({
			events: [lasting(3000, 0, 6000, 1000)],
			...baseParams,
		})
		const hill = layouts[0]?.hill
		expect(hill?.startFixed).toBe(true)
		expect(hill?.endFixed).toBe(false)
		expect([hill?.x0, hill?.coreX0, hill?.coreX1, hill?.x1]).toEqual([
			300, 300, 550, 650,
		])
		// The probable date marker sits in the middle of the event
		expect(layouts[0]?.dateMarkerX).toBe(450)
	})

	test("never rests a range narrower than its card: it hangs on a talon", () => {
		const layouts = buildEventLayouts({
			events: [createEvent({ date: 5000, dateUncertainty: 1000 })],
			...baseParams,
		})

		expect(layouts[0]?.card.width).toBe(EVENT_CARD_WIDTH)
		expect(layouts[0]?.resting).toBe(false)
		expect(layouts[0]?.markerHeight).toBe(EVENT_CONNECTOR_MIN_HEIGHT_PX)
	})

	test("stacks overlapping wide spans like the other cards", () => {
		const naturalLaneStep = EVENT_CARD_HEIGHT + EVENT_LANE_PEEK_GAP_PX
		const zoneHeight =
			naturalLaneStep +
			EVENT_CARD_HEIGHT +
			EVENT_CARD_MIN_BOTTOM_OFFSET_PX +
			EVENT_CONNECTOR_MIN_HEIGHT_PX

		const layouts = buildEventLayouts({
			events: [
				createEvent({ id: 1, date: 5000, dateUncertainty: 5000 }),
				createEvent({ id: 2, date: 5200, dateUncertainty: 5000 }),
			],
			...baseParams,
			zoneHeight,
		})

		expect(layouts).toHaveLength(2)
		expect(layouts[0]?.lane).toBe(0)
		expect(layouts[1]?.lane).toBe(1)
		// The lower interval rests on its hill; the upper one hangs on a talon
		expect(layouts[0]?.resting).toBe(true)
		expect(layouts[0]?.markerHeight).toBe(EVENT_HILL_HEIGHT_PX)
		expect(layouts[1]?.resting).toBe(false)
		expect(layouts[1]?.markerHeight).toBe(
			EVENT_CONNECTOR_MIN_HEIGHT_PX + naturalLaneStep,
		)
		expect(layouts[1]?.bottom).toBe(
			EVENT_CARD_MIN_BOTTOM_OFFSET_PX +
				EVENT_CONNECTOR_MIN_HEIGHT_PX +
				naturalLaneStep,
		)
	})

	test("keeps stacked cards apart when there is room", () => {
		// Point event at 4000 (lane 0), wide span starting after it (lane 1)
		const layouts = buildEventLayouts({
			events: [
				createEvent({ id: 1, date: 4000 }),
				createEvent({ id: 2, date: 6500, dateUncertainty: 5000 }),
			],
			...baseParams,
			zoneHeight: 1000,
		})

		const point = layouts[0]
		const span = layouts[1]
		expect(point?.lane).toBe(0)
		expect(span?.lane).toBe(1)
		expect(span?.card.width).toBeGreaterThan(EVENT_CARD_WIDTH)
		expect(point?.markerHeight).toBe(EVENT_CONNECTOR_MIN_HEIGHT_PX)
		expect(span?.markerHeight).toBeGreaterThan(EVENT_CONNECTOR_MIN_HEIGHT_PX)

		// Whole cards, one gap apart: the upper one starts above the lower one's top
		const laneStep = (span?.bottom ?? 0) - (point?.bottom ?? 0)
		expect(laneStep).toBe(EVENT_CARD_HEIGHT + EVENT_LANE_PEEK_GAP_PX)
		expect(laneStep).toBeGreaterThan(EVENT_CARD_HEIGHT)
	})

	test("overlaps cards like a deck only when the pile doesn't fit", () => {
		// Five cards on nearly the same date: one collision group, lanes 0 to 4
		const events = [0, 10, 20, 30, 40].map((offset, i) =>
			createEvent({ id: i + 1, date: 5000 + offset }),
		)
		// Room for the talon plus 150px: too little for 4 natural steps + one card
		const usable = 150
		const zoneHeight =
			EVENT_CARD_MIN_BOTTOM_OFFSET_PX + EVENT_CONNECTOR_MIN_HEIGHT_PX + usable

		const layouts = buildEventLayouts({ events, ...baseParams, zoneHeight })
		const byLane = [...layouts].sort((a, b) => a.lane - b.lane)
		const top = byLane[byLane.length - 1]
		const laneStep = (byLane[1]?.bottom ?? 0) - (byLane[0]?.bottom ?? 0)

		expect(top?.lane).toBe(4)
		expect(laneStep).toBeLessThan(EVENT_CARD_HEIGHT)
		// The pile fits exactly: the top card ends at the zone's top
		expect((top?.bottom ?? 0) + EVENT_CARD_HEIGHT).toBeCloseTo(zoneHeight, 5)
	})

	test("assigns overlapping cards to separate lanes", () => {
		const layouts = buildEventLayouts({
			events: [
				createEvent({ id: 1, date: 5000 }),
				createEvent({ id: 2, date: 5050 }),
			],
			...baseParams,
		})

		expect(layouts).toHaveLength(2)
		expect(layouts[0]?.lane).toBe(0)
		expect(layouts[1]?.lane).toBe(1)
		expect(layouts[1]?.bottom).toBeGreaterThan(layouts[0]?.bottom ?? 0)
	})

	test("keeps lane-0 cards above the events zone floor", () => {
		const layouts = buildEventLayouts({
			events: [createEvent({ date: 5000 })],
			...baseParams,
		})

		expect(layouts[0]?.bottom).toBe(
			EVENT_CARD_MIN_BOTTOM_OFFSET_PX + EVENT_CONNECTOR_MIN_HEIGHT_PX,
		)
		expect(layouts[0]?.markerHeight).toBe(EVENT_CONNECTOR_MIN_HEIGHT_PX)
		expect(layouts[0]?.anchor.width).toBe(1)
	})

	test("uses natural lane step from collapsed card height", () => {
		const peekGap = EVENT_LANE_PEEK_GAP_PX
		const naturalLaneStep = EVENT_CARD_HEIGHT + peekGap
		const zoneHeight =
			naturalLaneStep +
			EVENT_CARD_HEIGHT +
			EVENT_CARD_MIN_BOTTOM_OFFSET_PX +
			EVENT_CONNECTOR_MIN_HEIGHT_PX

		const layouts = buildEventLayouts({
			events: [
				createEvent({ id: 1, date: 5000 }),
				createEvent({ id: 2, date: 5050 }),
			],
			leftEdgeYear: 0,
			rightEdgeYear: 10_000,
			yearsPerPixel: 10,
			viewportWidth: 1000,
			zoneHeight,
		})

		expect(layouts[0]?.bottom).toBe(
			EVENT_CARD_MIN_BOTTOM_OFFSET_PX + EVENT_CONNECTOR_MIN_HEIGHT_PX,
		)
		expect(layouts[1]?.bottom).toBe(
			EVENT_CARD_MIN_BOTTOM_OFFSET_PX +
				EVENT_CONNECTOR_MIN_HEIGHT_PX +
				naturalLaneStep,
		)
	})

	test("compresses lane spacing when stack exceeds zone height", () => {
		const cardHeight = EVENT_CARD_HEIGHT
		const peekGap = EVENT_LANE_PEEK_GAP_PX
		// Room for the talon and one card plus 10px: too little for a second card at natural spacing
		const zoneHeight =
			EVENT_CARD_MIN_BOTTOM_OFFSET_PX +
			EVENT_CONNECTOR_MIN_HEIGHT_PX +
			cardHeight +
			10

		const layouts = buildEventLayouts({
			events: [
				createEvent({ id: 1, date: 5000 }),
				createEvent({ id: 2, date: 5050 }),
			],
			leftEdgeYear: 0,
			rightEdgeYear: 10_000,
			yearsPerPixel: 10,
			viewportWidth: 1000,
			zoneHeight,
			cardHeight,
			peekGap,
		})

		const laneStep = (layouts[1]?.bottom ?? 0) - (layouts[0]?.bottom ?? 0)
		expect(laneStep).toBeLessThan(cardHeight + peekGap)
	})

	test("does not compress unrelated groups when another group has a deep stack", () => {
		const cardHeight = EVENT_CARD_HEIGHT
		const peekGap = EVENT_LANE_PEEK_GAP_PX
		const naturalLaneStep = cardHeight + peekGap
		// Fits a 2-lane group at natural spacing, but not a 3-lane group.
		const zoneHeight =
			naturalLaneStep +
			cardHeight +
			1 +
			EVENT_CARD_MIN_BOTTOM_OFFSET_PX +
			EVENT_CONNECTOR_MIN_HEIGHT_PX

		const layouts = buildEventLayouts({
			events: [
				// Left group: two overlapping cards.
				createEvent({ id: 1, date: 5000 }),
				createEvent({ id: 2, date: 5050 }),
				// Right group: three cards clamped to the same viewport edge.
				createEvent({ id: 3, date: 9950 }),
				createEvent({ id: 4, date: 9960 }),
				createEvent({ id: 5, date: 9970 }),
			],
			leftEdgeYear: 0,
			rightEdgeYear: 10_000,
			yearsPerPixel: 10,
			viewportWidth: 1000,
			zoneHeight,
			cardHeight,
			peekGap,
		})

		const leftGroup = layouts.filter((layout) =>
			[1, 2].includes(layout.event.id),
		)
		const rightGroup = layouts.filter((layout) =>
			[3, 4, 5].includes(layout.event.id),
		)

		expect(leftGroup).toHaveLength(2)
		expect(rightGroup).toHaveLength(3)

		const naturalRaisedBottom =
			EVENT_CARD_MIN_BOTTOM_OFFSET_PX +
			EVENT_CONNECTOR_MIN_HEIGHT_PX +
			naturalLaneStep

		// Left group keeps natural spacing because it only needs two lanes.
		expect(leftGroup[1]?.bottom).toBe(naturalRaisedBottom)

		// Right group is compressed to fit three lanes in the same zone height.
		expect(rightGroup[1]?.bottom ?? 0).toBeLessThan(naturalRaisedBottom)
		expect(rightGroup[2]?.bottom ?? 0).toBeLessThan(
			EVENT_CARD_MIN_BOTTOM_OFFSET_PX +
				EVENT_CONNECTOR_MIN_HEIGHT_PX +
				naturalLaneStep * 2,
		)
	})

	describe("a small cluster chained to a deep pile", () => {
		const cardHeight = EVENT_CARD_HEIGHT
		const naturalLaneStep = cardHeight + EVENT_LANE_PEEK_GAP_PX
		// Room for three lanes at natural spacing, not for the seven of the deep pile
		const zoneHeight =
			EVENT_CARD_MIN_BOTTOM_OFFSET_PX +
			EVENT_CONNECTOR_MIN_HEIGHT_PX +
			2 * naturalLaneStep +
			cardHeight +
			6

		const layouts = buildEventLayouts({
			events: [
				// Small cluster on the left
				createEvent({ id: 1, date: 1000 }),
				createEvent({ id: 2, date: 1100 }),
				// A card that bridges the cluster and the pile
				createEvent({ id: 3, date: 3000 }),
				// Deep pile further right, out of the cluster's reach
				...Array.from({ length: 7 }, (_, i) =>
					createEvent({ id: 10 + i, date: 4800 + i * 10 }),
				),
			],
			leftEdgeYear: 0,
			rightEdgeYear: 10_000,
			yearsPerPixel: 10,
			viewportWidth: 1000,
			zoneHeight,
		})
		const byId = new Map(layouts.map((layout) => [layout.event.id, layout]))
		const overlap = (a: EventLayout, b: EventLayout): boolean =>
			a.collisionLeft < b.collisionRight && b.collisionLeft < a.collisionRight

		test("the cluster keeps its natural spacing", () => {
			const lower = byId.get(1)
			const upper = byId.get(2)
			expect(upper?.lane).toBe(1)
			expect((upper?.bottom ?? 0) - (lower?.bottom ?? 0)).toBe(naturalLaneStep)
		})

		test("the deep pile is compressed to fit the zone", () => {
			const pile = layouts.filter((layout) => layout.event.id >= 10)
			const steps = pile
				.sort((a, b) => a.lane - b.lane)
				.slice(1)
				.map((layout, i) => layout.bottom - (pile[i]?.bottom ?? 0))
			expect(Math.max(...steps)).toBeLessThan(naturalLaneStep)
		})

		test("every card stays inside the zone", () => {
			for (const layout of layouts) {
				expect(layout.bottom + cardHeight).toBeLessThanOrEqual(zoneHeight)
			}
		})

		test("a higher lane is never below a lower-lane card it overlaps", () => {
			for (const a of layouts) {
				for (const b of layouts) {
					if (a.lane < b.lane && overlap(a, b)) {
						expect(b.bottom).toBeGreaterThanOrEqual(a.bottom)
					}
				}
			}
		})
	})

	test("caps default z-index below selected for deep stacks", () => {
		const events = Array.from({ length: 25 }, (_, index) =>
			createEvent({ id: index + 1, date: 9950 + index }),
		)

		const layouts = buildEventLayouts({
			events,
			leftEdgeYear: 0,
			rightEdgeYear: 10_000,
			yearsPerPixel: 10,
			viewportWidth: 1000,
			zoneHeight: 300,
		})

		expect(
			layouts.every((layout) => layout.zIndexBase <= EVENT_Z_INDEX_MAX_DEFAULT),
		).toBe(true)
		expect(layouts[24]?.zIndexBase).toBe(EVENT_Z_INDEX_MAX_DEFAULT)
		expect(EVENT_Z_INDEX_SELECTED).toBeGreaterThan(EVENT_Z_INDEX_MAX_DEFAULT)
	})
})

describe("getTalonElbow", () => {
	const base = { talonWidth: 2, cardWidth: 200, viewportWidth: 1000 }

	test("none when the talon ends under its card", () => {
		expect(getTalonElbow({ ...base, talonX: 100, cardX: 0 })).toBeNull()
		expect(getTalonElbow({ ...base, talonX: 1, cardX: 0 })).toBeNull()
	})

	test("joins a talon left of an unfolded card kept off the edge", () => {
		expect(getTalonElbow({ ...base, talonX: 2, cardX: 8 })).toEqual({
			x0: 1,
			x1: 8,
		})
	})

	test("joins a talon right of its card", () => {
		expect(getTalonElbow({ ...base, talonX: 995, cardX: 600 })).toEqual({
			x0: 800,
			x1: 996,
		})
	})

	test("runs to the viewport edge when the date is off-screen", () => {
		expect(getTalonElbow({ ...base, talonX: -300, cardX: 8 })).toEqual({
			x0: 0,
			x1: 8,
		})
		expect(getTalonElbow({ ...base, talonX: 1300, cardX: 792 })).toEqual({
			x0: 992,
			x1: 1000,
		})
	})

	test("none when the card is flush with the edge the date is beyond", () => {
		expect(getTalonElbow({ ...base, talonX: -300, cardX: 0 })).toBeNull()
	})
})
