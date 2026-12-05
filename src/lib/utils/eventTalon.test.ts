import { describe, expect, test } from "bun:test"
import {
	EVENT_HILL_HEIGHT_PX,
	EVENT_HILL_HIT_Z_INDEX_MAX,
	EVENT_HILL_HIT_Z_INDEX_MIN,
	EVENTS_ZONE_AXIS_PX,
} from "#lib/constants/index.js"
import {
	getCardTextAlign,
	getClippedSides,
	getHillHitZIndex,
	getTalonHeights,
	getVisibleHill,
} from "#lib/utils/eventTalon.js"

const hill = {
	x0: -500,
	x1: 1500,
	coreX0: 400,
	coreX1: 600,
	startFixed: false,
	endFixed: false,
}

describe("getVisibleHill", () => {
	test("none without a hill, or when it is off-screen", () => {
		expect(getVisibleHill(null, 1000)).toBeNull()
		expect(getVisibleHill({ ...hill, x0: 1100, x1: 1200 }, 1000)).toBeNull()
	})

	test("crops a wide hill to the screen plus a margin, keeping its path offset", () => {
		const view = getVisibleHill(hill, 1000)
		expect(view?.left).toBe(-40)
		expect(view?.width).toBe(1080)
		expect(view?.offsetX).toBe(-460)
		expect(view?.path.startsWith("M")).toBe(true)
	})
})

describe("getTalonHeights", () => {
	test("from the axis, and from the top of the hill", () => {
		const bottom = EVENTS_ZONE_AXIS_PX + 100
		expect(getTalonHeights(bottom)).toEqual({
			fromAxis: 100,
			fromHill: 100 - EVENT_HILL_HEIGHT_PX,
		})
	})

	test("never negative for a card resting on its hill", () => {
		const bottom = EVENTS_ZONE_AXIS_PX + EVENT_HILL_HEIGHT_PX
		expect(getTalonHeights(bottom).fromHill).toBe(0)
	})
})

describe("getCardTextAlign", () => {
	const card = {
		cardX: 0,
		cardWidth: 200,
		shape: "point" as const,
		expanded: false,
	}

	test("follows the talon along the card", () => {
		expect(getCardTextAlign({ ...card, talonX: 20 })).toBe("left")
		expect(getCardTextAlign({ ...card, talonX: 100 })).toBe("center")
		expect(getCardTextAlign({ ...card, talonX: 180 })).toBe("right")
	})

	test("an unfolded card or an interval reads from the left", () => {
		expect(getCardTextAlign({ ...card, talonX: 180, expanded: true })).toBe(
			"left",
		)
		expect(getCardTextAlign({ ...card, talonX: 180, shape: "interval" })).toBe(
			"left",
		)
	})
})

describe("getClippedSides", () => {
	test("open on the sides cut by the viewport", () => {
		expect(getClippedSides({ x: 0, width: 1000 }, 1000)).toEqual({
			left: true,
			right: true,
		})
		expect(getClippedSides({ x: 100, width: 200 }, 1000)).toEqual({
			left: false,
			right: false,
		})
	})
})

describe("getHillHitZIndex", () => {
	test("stacks narrower hills above wider ones, within its range", () => {
		const narrow = getHillHitZIndex(10)
		const wide = getHillHitZIndex(400)
		expect(narrow).toBeGreaterThan(wide)
		expect(getHillHitZIndex(0)).toBe(EVENT_HILL_HIT_Z_INDEX_MAX)
		expect(getHillHitZIndex(1e12)).toBe(EVENT_HILL_HIT_Z_INDEX_MIN)
	})
})
