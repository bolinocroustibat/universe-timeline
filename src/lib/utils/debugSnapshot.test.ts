import { describe, expect, test } from "bun:test"
import type { PointEvent } from "#lib/types/index.js"
import {
	describeEventLayout,
	roundForDebug,
	summarizeEventLayouts,
} from "#lib/utils/debugSnapshot.js"
import { buildEventLayouts } from "#lib/utils/eventLayout.js"

const event = (id: number, date: number): PointEvent => ({
	id,
	parentPeriodId: null,
	date,
	dateUncertainty: 0,
	name: { en: `Event ${id}`, fr: `Événement ${id}` },
	description: { en: "", fr: "" },
	image: "",
})

const layoutsOf = (events: PointEvent[], openCeiling: number) =>
	buildEventLayouts({
		events,
		leftEdgeYear: 0,
		rightEdgeYear: 10_000,
		yearsPerPixel: 10,
		viewportWidth: 1000,
		openCeiling,
	})

describe("roundForDebug", () => {
	test("rounds to the given decimals", () => {
		expect(roundForDebug(12.345)).toBe(12.3)
		expect(roundForDebug(12.345, 2)).toBe(12.35)
	})
})

describe("summarizeEventLayouts", () => {
	test("counts events and lanes, and sees a squeezed pile", () => {
		const pile = Array.from({ length: 8 }, (_, i) => event(i + 1, 5000 + i))
		const roomy = summarizeEventLayouts(layoutsOf(pile, 2000), 10, 2000)
		expect(roomy).toMatchObject({
			total: 10,
			visible: 8,
			lanes: 8,
			pileCompressed: false,
		})
		const tight = summarizeEventLayouts(layoutsOf(pile, 200), 10, 200)
		expect(tight.pileCompressed).toBe(true)
	})
})

describe("describeEventLayout", () => {
	test("gives the event's dates and its folded card geometry", () => {
		const [layout] = layoutsOf([event(7, 5000)], 500)
		if (!layout) throw new Error("no layout")
		expect(describeEventLayout(layout, null)).toMatchObject({
			id: 7,
			name: "Event 7",
			date: 5000,
			shape: "point",
			talonX: 500,
			cardX: 400,
			cardWidth: 200,
			unfoldedX: null,
		})
	})
})
