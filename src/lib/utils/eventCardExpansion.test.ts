import { describe, expect, test } from "bun:test"
import { EVENT_CARD_EXPANDED_WIDTH } from "#lib/constants/index.js"
import {
	EXPANDED_CARD_MARGIN_PX,
	getExpandedEventCardGeometry,
} from "#lib/utils/eventCardExpansion.js"
import { EVENT_CARD_HEIGHT } from "#lib/utils/eventLayout.js"

const SHORT = "Sudden appearance of most modern animal phyla."
const LONG = Array.from(
	{ length: 40 },
	() => "A long sentence of description.",
).join(" ")

const base = {
	cardX: 400,
	cardWidth: 200,
	isInterval: false,
	bottom: 60,
	roomHeight: 500,
	viewportWidth: 1200,
	title: "Cambrian explosion",
	description: SHORT,
}

describe("getExpandedEventCardGeometry", () => {
	test("widens to the expanded width, centred on the folded card", () => {
		const g = getExpandedEventCardGeometry(base)
		expect(g.width).toBe(EVENT_CARD_EXPANDED_WIDTH)
		// Folded card centre: 400 + 100 = 500
		expect(g.x + g.width / 2).toBe(500)
	})

	test("stays inside the viewport near an edge", () => {
		const g = getExpandedEventCardGeometry({ ...base, cardX: 1000 })
		expect(g.x + g.width).toBe(1200 - EXPANDED_CARD_MARGIN_PX)
		const left = getExpandedEventCardGeometry({ ...base, cardX: 0 })
		expect(left.x).toBe(EXPANDED_CARD_MARGIN_PX)
	})

	test("never gets wider than the viewport allows", () => {
		const g = getExpandedEventCardGeometry({
			...base,
			cardX: 20,
			viewportWidth: 260,
		})
		expect(g.width).toBe(260 - EXPANDED_CARD_MARGIN_PX * 2)
		expect(g.x).toBe(EXPANDED_CARD_MARGIN_PX)
	})

	test("keeps a wide interval's width and position", () => {
		const g = getExpandedEventCardGeometry({
			...base,
			isInterval: true,
			cardX: 120,
			cardWidth: 480,
		})
		expect(g.x).toBe(120)
		expect(g.width).toBe(480)
	})

	test("a one-line title keeps the folded card's footer height", () => {
		const g = getExpandedEventCardGeometry(base)
		expect(g.footerHeight).toBe(EVENT_CARD_HEIGHT)
	})

	test("the footer grows for a two-line title", () => {
		const g = getExpandedEventCardGeometry({
			...base,
			title: "Discovery of the Americas by Christopher Columbus and his crew",
		})
		expect(g.footerHeight).toBeGreaterThan(EVENT_CARD_HEIGHT)
	})

	test("a short description fits without scrolling", () => {
		const g = getExpandedEventCardGeometry(base)
		expect(g.scrolls).toBe(false)
		expect(g.height).toBeGreaterThan(g.footerHeight)
	})

	test("caps the height to the room above the card; the description then scrolls", () => {
		const g = getExpandedEventCardGeometry({
			...base,
			description: LONG,
			roomHeight: 300,
			bottom: 100,
		})
		expect(g.scrolls).toBe(true)
		expect(g.height).toBe(300 - 100 - EXPANDED_CARD_MARGIN_PX)
	})

	test("is never shorter than its footer, even with no room above", () => {
		const g = getExpandedEventCardGeometry({
			...base,
			description: LONG,
			roomHeight: 120,
			bottom: 100,
		})
		expect(g.height).toBe(g.footerHeight)
	})
})
