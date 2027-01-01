import { describe, expect, test } from "bun:test"
import type { Event, GeologicalPeriod, PointEvent } from "#lib/types/index.js"
import {
	describeEventLayout,
	roundForDebug,
	summarizeEventLayouts,
	summarizeTimelineData,
} from "#lib/utils/debugSnapshot.js"
import { buildEventLayouts } from "#lib/utils/eventLayout.js"

const event = (id: number, date: number): PointEvent => ({
	id,
	date,
	dateUncertainty: 0,
	importance: 1,
	name: { en: `Event ${id}`, fr: `Événement ${id}` },
	description: { en: "", fr: "" },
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

describe("summarizeTimelineData", () => {
	const image = {
		file: "a.webp",
		width: 600,
		height: 400,
		alt: { en: "", fr: "" },
		author: "",
		licence: "CC0",
		url: "",
	}
	const period: GeologicalPeriod = {
		id: 7,
		parentPeriodId: null,
		start: -1000,
		end: -500,
		startUncertainty: 0,
		endUncertainty: 0,
		duration: 500,
		name: { en: "P", fr: "P" },
		description: { en: "Before [Event 3](event:3).", fr: "" },
		color: "#000",
	}
	const events: Event[] = [
		{
			...event(1, -1000),
			dateUncertainty: 200,
			image,
			sources: [
				{ label: "Paper", url: "https://doi.org/10.1/x" },
				{ label: "Wikipedia", url: "https://en.wikipedia.org/wiki/X" },
			],
		},
		{
			...event(2, 0),
			importance: 2,
			dateUncertainty: 20,
			description: { en: "After [Event 1](event:1) in [P](period:7).", fr: "" },
		},
		{
			id: 3,
			startDate: -100,
			startUncertainty: 10,
			endDate: -50,
			endUncertainty: 10,
			importance: 2,
			name: { en: "Event 3", fr: "Événement 3" },
			description: { en: "", fr: "" },
		},
	]

	test("sums up the events, the periods, their images, links, sources and margins", () => {
		expect(summarizeTimelineData(events, [period], 0)).toEqual({
			events: 3,
			periods: 1,
			eventsByTier: "1 2 0 0",
			pointEvents: 2,
			lastingEvents: 1,
			illustratedEvents: 1,
			illustratedPercent: 33.3,
			illustratedByTier: "100% 0% — —",
			descriptionLinks: 3,
			cardsNeverLinked: 1,
			sourcesPerEvent: 0.67,
			eventsWithDoi: 1,
			// Half-margins over ages: 100/1000 and 5/100 (event 2, of age 0, is left out)
			medianRelativeMarginPercent: 7.5,
		})
	})

	test("has no percentages before the events are loaded", () => {
		const empty = summarizeTimelineData([], [], 0)
		expect(empty.illustratedPercent).toBeNull()
		expect(empty.medianRelativeMarginPercent).toBeNull()
	})
})
