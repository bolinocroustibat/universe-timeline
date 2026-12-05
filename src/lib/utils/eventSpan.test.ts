import { describe, expect, test } from "bun:test"
import type { Event } from "#lib/types/index.js"
import { getEventBounds, getEventDateRange } from "#lib/utils/eventSpan.js"

function event(overrides: Partial<Event>): Event {
	return {
		id: 1,
		parentPeriodId: null,
		color: "#000",
		date: 1000,
		dateUncertainty: null,
		name: { en: "", fr: "" },
		description: { en: "", fr: "" },
		image: "",
		...overrides,
	}
}

describe("getEventBounds", () => {
	test("a precise date is a fixed point", () => {
		const b = getEventBounds(event({ date: 1000 }))
		expect([b.extentStart, b.extentEnd, b.center]).toEqual([1000, 1000, 1000])
		expect(b.startFixed && b.endFixed).toBe(true)
	})

	test("a date with a margin: uncertain bounds, no certain core", () => {
		const b = getEventBounds(event({ date: 1000, dateUncertainty: 200 }))
		expect([b.extentStart, b.extentEnd]).toEqual([900, 1100])
		expect([b.coreStart, b.coreEnd]).toEqual([1000, 1000])
		expect(b.startFixed || b.endFixed).toBe(false)
	})

	test("a lasting event with fixed bounds is certain all along", () => {
		const b = getEventBounds(event({ date: 1337, endDate: 1453 }))
		expect([b.extentStart, b.coreStart, b.coreEnd, b.extentEnd]).toEqual([
			1337, 1337, 1453, 1453,
		])
		expect(b.startFixed && b.endFixed).toBe(true)
		expect(b.center).toBe(1395)
	})

	test("fixed start, uncertain end", () => {
		const b = getEventBounds(
			event({
				date: 1000,
				dateUncertainty: 0,
				endDate: 1500,
				endUncertainty: 100,
			}),
		)
		expect([b.extentStart, b.coreStart, b.coreEnd, b.extentEnd]).toEqual([
			1000, 1000, 1450, 1550,
		])
		expect(b.startFixed).toBe(true)
		expect(b.endFixed).toBe(false)
	})

	test("uncertainties wider than the duration collapse the core", () => {
		const b = getEventBounds(
			event({
				date: 1000,
				dateUncertainty: 400,
				endDate: 1100,
				endUncertainty: 400,
			}),
		)
		expect(b.coreStart).toBe(b.coreEnd)
		expect(b.coreStart).toBe(1050)
	})
})

describe("getEventDateRange", () => {
	test("spans the whole extent, centred on the probable date", () => {
		expect(
			getEventDateRange(
				event({
					date: 1000,
					dateUncertainty: 100,
					endDate: 2000,
					endUncertainty: 200,
				}),
			),
		).toEqual({ start: 950, end: 2100, center: 1500 })
	})
})
