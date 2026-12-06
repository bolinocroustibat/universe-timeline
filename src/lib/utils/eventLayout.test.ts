import { describe, expect, test } from "bun:test"
import {
	EVENT_CARD_BORDER_PX,
	EVENT_CARD_EDGE_MARGIN_PX,
	EVENT_CARD_HEIGHT,
	EVENT_CARD_WIDTH,
	EVENT_CONNECTOR_MIN_HEIGHT_PX,
	EVENT_HILL_HEIGHT_PX,
	EVENT_HILL_MIN_WIDTH_PX,
	EVENT_LANE_MAX_STRETCH,
	EVENT_LANE_PEEK_GAP_PX,
	EVENT_TALON_WIDTH_PX,
	STAGE_AXIS_PX,
} from "#lib/constants/index.js"
import type { LastingEvent, PointEvent } from "#lib/types/index.js"
import {
	buildEventLayouts,
	clampCardToViewport,
	type EventLayout,
	getEventCardXPosition,
	sortLayoutsForPainting,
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
	// The talon reaches this far from its centre, border included
	const reach = EVENT_TALON_WIDTH_PX / 2 + EVENT_CARD_BORDER_PX

	test("centers card on marker when there is room", () => {
		expect(
			getEventCardXPosition({
				talonX: 500,
				viewportWidth: 1000,
			}),
		).toBe(400)
	})

	test("keeps a small margin from the viewport edges, so the border shows", () => {
		expect(getEventCardXPosition({ talonX: 50, viewportWidth: 1000 })).toBe(
			EVENT_CARD_EDGE_MARGIN_PX,
		)
		expect(getEventCardXPosition({ talonX: 980, viewportWidth: 1000 })).toBe(
			800 - EVENT_CARD_EDGE_MARGIN_PX,
		)
	})

	test("shrinks the margin so a talon near the edge stays inside the card", () => {
		const left = getEventCardXPosition({ talonX: 4, viewportWidth: 1000 })
		expect(left).toBeLessThanOrEqual(4 - reach)
		expect(left).toBeGreaterThanOrEqual(0)

		const right = getEventCardXPosition({ talonX: 996, viewportWidth: 1000 })
		expect(right + EVENT_CARD_WIDTH).toBeGreaterThanOrEqual(996 + reach)
		expect(right + EVENT_CARD_WIDTH).toBeLessThanOrEqual(1000)
	})

	test("comes flush with the edge when the date is off-screen", () => {
		expect(getEventCardXPosition({ talonX: -300, viewportWidth: 1000 })).toBe(0)
		expect(getEventCardXPosition({ talonX: 1300, viewportWidth: 1000 })).toBe(
			800,
		)
	})
})

describe("clampCardToViewport", () => {
	test("moves continuously as the talon crosses the edge", () => {
		const at = (talonX: number): number =>
			clampCardToViewport({
				centeredX: talonX - 100,
				width: 200,
				talonX,
				viewportWidth: 1000,
				margin: 8,
			})
		let previous = at(20)
		for (let talonX = 20; talonX >= -10; talonX -= 0.5) {
			const x = at(talonX)
			expect(Math.abs(x - previous)).toBeLessThanOrEqual(0.5)
			previous = x
		}
		expect(at(20)).toBe(8)
		expect(at(-10)).toBe(0)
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

/** Talon of a lane-0 card with room: the hill band plus a gap stretched to its cap */
const STRETCHED_TALON_PX =
	EVENT_HILL_HEIGHT_PX +
	(EVENT_CARD_HEIGHT + EVENT_LANE_PEEK_GAP_PX) * EVENT_LANE_MAX_STRETCH -
	EVENT_CARD_HEIGHT

describe("buildEventLayouts", () => {
	const baseParams = {
		leftEdgeYear: 0,
		rightEdgeYear: 10_000,
		yearsPerPixel: 10,
		viewportWidth: 1000,
		openCeiling: 300,
	}

	test("draws a margin narrower than 1px as a point", () => {
		const layouts = buildEventLayouts({
			events: [createEvent({ dateUncertainty: 5 })],
			...baseParams,
		})

		expect(layouts).toHaveLength(1)
		expect(layouts[0]?.shape).toBe("point")
		expect(layouts[0]?.anchor.width).toBe(1)
	})

	test("draws a margin narrower than the card as a range", () => {
		const layouts = buildEventLayouts({
			events: [createEvent({ date: 5000, dateUncertainty: 1000 })],
			...baseParams,
		})

		expect(layouts[0]?.shape).toBe("range")
		expect(layouts[0]?.card.width).toBe(EVENT_CARD_WIDTH)
		expect(layouts[0]?.anchor.width).toBeGreaterThanOrEqual(1)
		expect(layouts[0]?.anchor.width).toBeLessThan(EVENT_CARD_WIDTH)
		expect(layouts[0]?.markerHeight).toBe(STRETCHED_TALON_PX)
	})

	test("hangs a lone interval above its hill, its card spanning the duration", () => {
		const layouts = buildEventLayouts({
			events: [createEvent({ date: 5000, dateUncertainty: 5000 })],
			...baseParams,
		})

		expect(layouts[0]?.shape).toBe("interval")
		expect(layouts[0]?.anchor.width).toBeGreaterThan(EVENT_CARD_WIDTH)
		expect(layouts[0]?.card.width).toBe(layouts[0]?.anchor.width)
		expect(layouts[0]?.card.x).toBe(layouts[0]?.anchor.x)
		expect(layouts[0]?.hill).not.toBeNull()
		expect(layouts[0]?.markerHeight).toBe(STRETCHED_TALON_PX)
		expect(layouts[0]?.bottom).toBe(STAGE_AXIS_PX + STRETCHED_TALON_PX)
		// A visible line between the card and the top of its hill
		expect(EVENT_CONNECTOR_MIN_HEIGHT_PX).toBeGreaterThan(EVENT_HILL_HEIGHT_PX)
	})

	test("spans an interval exactly as wide as the card", () => {
		// 2000 years at 10 years/px = 200px = EVENT_CARD_WIDTH
		const layouts = buildEventLayouts({
			events: [createEvent({ date: 5000, dateUncertainty: 2000 })],
			...baseParams,
		})

		expect(layouts[0]?.anchor.width).toBe(EVENT_CARD_WIDTH)
		expect(layouts[0]?.shape).toBe("interval")
	})

	test("hangs a lane-0 interval that overlaps another event at the same height as a point", () => {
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
		expect(interval?.markerHeight).toBe(STRETCHED_TALON_PX)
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

	test("hangs a range narrower than its card on a talon", () => {
		const layouts = buildEventLayouts({
			events: [createEvent({ date: 5000, dateUncertainty: 1000 })],
			...baseParams,
		})

		expect(layouts[0]?.card.width).toBe(EVENT_CARD_WIDTH)
		expect(layouts[0]?.markerHeight).toBe(STRETCHED_TALON_PX)
	})

	test("stacks overlapping wide spans like the other cards", () => {
		const naturalLaneStep = EVENT_CARD_HEIGHT + EVENT_LANE_PEEK_GAP_PX
		const openCeiling =
			naturalLaneStep +
			EVENT_CARD_HEIGHT +
			STAGE_AXIS_PX +
			EVENT_CONNECTOR_MIN_HEIGHT_PX

		const layouts = buildEventLayouts({
			events: [
				createEvent({ id: 1, date: 5000, dateUncertainty: 5000 }),
				createEvent({ id: 2, date: 5200, dateUncertainty: 5000 }),
			],
			...baseParams,
			openCeiling,
		})

		expect(layouts).toHaveLength(2)
		expect(layouts[0]?.lane).toBe(0)
		expect(layouts[1]?.lane).toBe(1)
		// Both hang on talons, one natural lane step apart
		expect(layouts[0]?.markerHeight).toBe(EVENT_CONNECTOR_MIN_HEIGHT_PX)
		expect(layouts[1]?.markerHeight).toBe(
			EVENT_CONNECTOR_MIN_HEIGHT_PX + naturalLaneStep,
		)
		expect(layouts[1]?.bottom).toBe(
			STAGE_AXIS_PX + EVENT_CONNECTOR_MIN_HEIGHT_PX + naturalLaneStep,
		)
	})

	test("stretches the gap between stacked cards when there is room, up to a cap", () => {
		// Point event at 4000 (lane 0), wide span starting after it (lane 1)
		const layouts = buildEventLayouts({
			events: [
				createEvent({ id: 1, date: 4000 }),
				createEvent({ id: 2, date: 6500, dateUncertainty: 5000 }),
			],
			...baseParams,
			openCeiling: 1000,
		})

		const point = layouts[0]
		const span = layouts[1]
		expect(point?.lane).toBe(0)
		expect(span?.lane).toBe(1)
		expect(span?.card.width).toBeGreaterThan(EVENT_CARD_WIDTH)
		expect(point?.markerHeight).toBe(STRETCHED_TALON_PX)
		expect(span?.markerHeight).toBeGreaterThan(EVENT_CONNECTOR_MIN_HEIGHT_PX)

		// Whole cards, apart: plenty of room, so the step stretches to its cap
		const laneStep = (span?.bottom ?? 0) - (point?.bottom ?? 0)
		expect(laneStep).toBe(
			(EVENT_CARD_HEIGHT + EVENT_LANE_PEEK_GAP_PX) * EVENT_LANE_MAX_STRETCH,
		)
		expect(laneStep).toBeGreaterThan(EVENT_CARD_HEIGHT)
		// The gap under the lane-0 card, above the hill band, is the same as between cards
		expect((point?.markerHeight ?? 0) - EVENT_HILL_HEIGHT_PX).toBe(
			laneStep - EVENT_CARD_HEIGHT,
		)
	})

	test("overlaps cards like a deck only when the pile doesn't fit", () => {
		// Five cards on nearly the same date: one collision group, lanes 0 to 4
		const events = [0, 10, 20, 30, 40].map((offset, i) =>
			createEvent({ id: i + 1, date: 5000 + offset }),
		)
		// Room for the talon plus 150px: too little for 4 natural steps + one card
		const usable = 150
		const openCeiling = STAGE_AXIS_PX + EVENT_CONNECTOR_MIN_HEIGHT_PX + usable

		const layouts = buildEventLayouts({ events, ...baseParams, openCeiling })
		const byLane = [...layouts].sort((a, b) => a.lane - b.lane)
		const top = byLane[byLane.length - 1]
		const laneStep = (byLane[1]?.bottom ?? 0) - (byLane[0]?.bottom ?? 0)

		expect(top?.lane).toBe(4)
		expect(laneStep).toBeLessThan(EVENT_CARD_HEIGHT)
		// The pile fits exactly: the top card ends at the ceiling
		expect((top?.bottom ?? 0) + EVENT_CARD_HEIGHT).toBeCloseTo(openCeiling, 5)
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

	test("keeps lane-0 cards above the stage floor", () => {
		const layouts = buildEventLayouts({
			events: [createEvent({ date: 5000 })],
			...baseParams,
		})

		// A lone card with room: its gap above the hill band stretched to the cap
		expect(layouts[0]?.bottom).toBe(STAGE_AXIS_PX + STRETCHED_TALON_PX)
		expect(layouts[0]?.markerHeight).toBe(STRETCHED_TALON_PX)
		expect(layouts[0]?.anchor.width).toBe(1)
	})

	test("uses natural lane step from collapsed card height", () => {
		const peekGap = EVENT_LANE_PEEK_GAP_PX
		const naturalLaneStep = EVENT_CARD_HEIGHT + peekGap
		const openCeiling =
			naturalLaneStep +
			EVENT_CARD_HEIGHT +
			STAGE_AXIS_PX +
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
			openCeiling,
		})

		expect(layouts[0]?.bottom).toBe(
			STAGE_AXIS_PX + EVENT_CONNECTOR_MIN_HEIGHT_PX,
		)
		expect(layouts[1]?.bottom).toBe(
			STAGE_AXIS_PX + EVENT_CONNECTOR_MIN_HEIGHT_PX + naturalLaneStep,
		)
	})

	test("compresses lane spacing when stack exceeds zone height", () => {
		const cardHeight = EVENT_CARD_HEIGHT
		const peekGap = EVENT_LANE_PEEK_GAP_PX
		// Room for the talon and one card plus 10px: too little for a second card at natural spacing
		const openCeiling =
			STAGE_AXIS_PX + EVENT_CONNECTOR_MIN_HEIGHT_PX + cardHeight + 10

		const layouts = buildEventLayouts({
			events: [
				createEvent({ id: 1, date: 5000 }),
				createEvent({ id: 2, date: 5050 }),
			],
			leftEdgeYear: 0,
			rightEdgeYear: 10_000,
			yearsPerPixel: 10,
			viewportWidth: 1000,
			openCeiling,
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
		const openCeiling =
			naturalLaneStep +
			cardHeight +
			1 +
			STAGE_AXIS_PX +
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
			openCeiling,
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
			STAGE_AXIS_PX + EVENT_CONNECTOR_MIN_HEIGHT_PX + naturalLaneStep

		// Left group is not compressed because it only needs two lanes (it even
		// stretches into the 1px to spare).
		expect(leftGroup[1]?.bottom ?? 0).toBeGreaterThanOrEqual(
			naturalRaisedBottom,
		)

		// Right group is compressed to fit three lanes in the same zone height.
		expect(rightGroup[1]?.bottom ?? 0).toBeLessThan(naturalRaisedBottom)
		expect(rightGroup[2]?.bottom ?? 0).toBeLessThan(
			STAGE_AXIS_PX + EVENT_CONNECTOR_MIN_HEIGHT_PX + naturalLaneStep * 2,
		)
	})

	describe("a small cluster chained to a deep pile", () => {
		const cardHeight = EVENT_CARD_HEIGHT
		const naturalLaneStep = cardHeight + EVENT_LANE_PEEK_GAP_PX
		// Room for three lanes at natural spacing, not for the seven of the deep pile
		const openCeiling =
			STAGE_AXIS_PX +
			EVENT_CONNECTOR_MIN_HEIGHT_PX +
			2 * naturalLaneStep +
			cardHeight +
			6

		const layouts = buildEventLayouts({
			events: [
				// Small cluster on the left
				createEvent({ id: 1, date: 1000 }),
				createEvent({ id: 2, date: 1100 }),
				// A card that bridges the cluster (through id 2 only: id 1's card, kept
				// EVENT_CARD_EDGE_MARGIN_PX off the edge, ends at 202) and the pile
				createEvent({ id: 3, date: 3020 }),
				// Deep pile further right, out of the cluster's reach
				...Array.from({ length: 7 }, (_, i) =>
					createEvent({ id: 10 + i, date: 4800 + i * 10 }),
				),
			],
			leftEdgeYear: 0,
			rightEdgeYear: 10_000,
			yearsPerPixel: 10,
			viewportWidth: 1000,
			openCeiling,
		})
		const byId = new Map(layouts.map((layout) => [layout.event.id, layout]))
		const overlap = (a: EventLayout, b: EventLayout): boolean =>
			a.collisionLeft < b.collisionRight && b.collisionLeft < a.collisionRight

		test("the cluster is not compressed, and stretches into its room", () => {
			const lower = byId.get(1)
			const upper = byId.get(2)
			expect(upper?.lane).toBe(1)
			const step = (upper?.bottom ?? 0) - (lower?.bottom ?? 0)
			expect(step).toBeGreaterThanOrEqual(naturalLaneStep)
			expect(step).toBeLessThanOrEqual(naturalLaneStep * EVENT_LANE_MAX_STRETCH)
		})

		test("the deep pile is compressed to fit under the ceiling", () => {
			const pile = layouts.filter((layout) => layout.event.id >= 10)
			const steps = pile
				.sort((a, b) => a.lane - b.lane)
				.slice(1)
				.map((layout, i) => layout.bottom - (pile[i]?.bottom ?? 0))
			expect(Math.max(...steps)).toBeLessThan(naturalLaneStep)
		})

		test("every card stays under the ceiling", () => {
			for (const layout of layouts) {
				expect(layout.bottom + cardHeight).toBeLessThanOrEqual(openCeiling)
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

	test("paints the highest lanes first, so lower cards cover them", () => {
		const events = Array.from({ length: 25 }, (_, index) =>
			createEvent({ id: index + 1, date: 9950 + index }),
		)
		const layouts = buildEventLayouts({
			events,
			leftEdgeYear: 0,
			rightEdgeYear: 10_000,
			yearsPerPixel: 10,
			viewportWidth: 1000,
			openCeiling: 300,
		})

		const lanes = sortLayoutsForPainting(layouts).map((layout) => layout.lane)
		expect(lanes).toEqual([...lanes].sort((a, b) => b - a))
		expect(lanes.at(-1)).toBe(0)
		// A copy: the layouts keep their chronological order
		expect(layouts[0]?.event.id).toBe(1)
	})
})

describe("buildEventLayouts under the geological periods band", () => {
	// Five cards on nearly the same date: lanes 0 to 4
	const pileAt = (date: number, firstId: number) =>
		[0, 10, 20, 30, 40].map((offset, i) =>
			createEvent({ id: firstId + i, date: date + offset }),
		)
	const params = {
		leftEdgeYear: 0,
		rightEdgeYear: 10_000,
		yearsPerPixel: 10,
		viewportWidth: 1000,
		openCeiling: 600,
		ceilingUnderPeriods: 250,
		periodsStartX: 500,
	}
	const topOf = (layouts: ReturnType<typeof buildEventLayouts>) =>
		Math.max(...layouts.map((layout) => layout.bottom + EVENT_CARD_HEIGHT))

	test("a pile in the open reaches higher than one under the band", () => {
		const open = buildEventLayouts({ events: pileAt(1500, 1), ...params })
		const under = buildEventLayouts({ events: pileAt(8000, 1), ...params })
		expect(topOf(under)).toBeLessThanOrEqual(params.ceilingUnderPeriods + 1e-6)
		expect(topOf(open)).toBeGreaterThan(params.ceilingUnderPeriods)
		expect(topOf(open)).toBeLessThanOrEqual(params.openCeiling + 1e-6)
	})

	test("a pile straddling where the band starts stays under it", () => {
		// Card centred on x=500: its box reaches past periodsStartX
		const layouts = buildEventLayouts({ events: pileAt(5000, 1), ...params })
		expect(topOf(layouts)).toBeLessThanOrEqual(
			params.ceilingUnderPeriods + 1e-6,
		)
	})

	test("without a band, both ceilings are the open one", () => {
		const { ceilingUnderPeriods, periodsStartX, ...withoutBand } = params
		const layouts = buildEventLayouts({
			events: pileAt(8000, 1),
			...withoutBand,
		})
		expect(topOf(layouts)).toBeGreaterThan(ceilingUnderPeriods)
		expect(periodsStartX).toBe(500)
	})
})
