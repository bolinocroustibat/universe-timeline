import { describe, expect, test } from "bun:test"
import {
	EVENT_CARD_MIN_BOTTOM_OFFSET_PX,
	EVENT_HILL_HEIGHT_PX,
} from "#lib/constants/index.js"
import {
	getCardTextAlign,
	getClippedSides,
	getTalonElbow,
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
		const bottom = EVENT_CARD_MIN_BOTTOM_OFFSET_PX + 100
		expect(getTalonHeights(bottom)).toEqual({
			fromAxis: 100,
			fromHill: 100 - EVENT_HILL_HEIGHT_PX,
		})
	})

	test("never negative for a card resting on its hill", () => {
		const bottom = EVENT_CARD_MIN_BOTTOM_OFFSET_PX + EVENT_HILL_HEIGHT_PX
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
