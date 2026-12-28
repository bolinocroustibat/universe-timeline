import { describe, expect, test } from "bun:test"
import {
	FLIGHT_MAX_MS,
	FLIGHT_MIN_MS,
	TIME_CONSTANTS,
	ZOOM_SCALES,
} from "#lib/constants/index.js"
import {
	createFlight,
	type FlightView,
	getFlightDurationMs,
} from "#lib/utils/timelineFlight.js"

const samples = (count: number): number[] =>
	Array.from({ length: count + 1 }, (_, i) => i / count)

describe("createFlight", () => {
	test("starts and ends exactly on its two views", () => {
		const from = { center: -4_000_000_000, span: 1_000_000_000 }
		const to = { center: -66_000_000, span: 3_000_000 }
		const flight = createFlight(from, to)
		expect(flight.at(0)).toEqual(from)
		expect(flight.at(1)).toEqual(to)
	})

	test("zooms out above both spans when the centres are far apart", () => {
		const from = { center: -10_000_000_000, span: 10_000 }
		const to = { center: 1_000, span: 10_000 }
		const flight = createFlight(from, to)
		const highest = Math.max(...samples(100).map((s) => flight.at(s).span))
		expect(highest).toBeGreaterThan(1_000_000 * from.span)
	})

	test("moves the centre steadily from one end to the other", () => {
		const from = { center: -3_000_000_000, span: 5_000_000 }
		const to = { center: -500_000_000, span: 30_000_000 }
		const flight = createFlight(from, to)
		const centres = samples(100).map((s) => flight.at(s).center)
		for (let i = 1; i < centres.length; i++) {
			expect(centres[i]).toBeGreaterThanOrEqual(centres[i - 1])
		}
	})

	test("is a plain zoom when both views share their centre", () => {
		const from = { center: -1_000_000, span: 10_000_000 }
		const to = { center: -1_000_000, span: 10_000 }
		const flight = createFlight(from, to)
		const views = samples(50).map((s) => flight.at(s))
		for (let i = 1; i < views.length; i++) {
			expect(views[i].center).toBe(from.center)
			expect(views[i].span).toBeLessThan(views[i - 1].span)
		}
		expect(flight.length).toBeCloseTo(Math.log(1_000) / Math.SQRT2)
	})

	test("holds from the whole timeline down to the deepest zoom", () => {
		const widest = ZOOM_SCALES[0].viewportYearSpan
		const deepest = ZOOM_SCALES[ZOOM_SCALES.length - 1].viewportYearSpan
		const from: FlightView = {
			center: TIME_CONSTANTS.START_YEAR + widest / 2,
			span: widest,
		}
		const to: FlightView = {
			center: TIME_CONSTANTS.END_YEAR - deepest / 2,
			span: deepest,
		}
		const flight = createFlight(from, to)
		expect(Number.isFinite(flight.length)).toBe(true)
		const nearEnd = flight.at(1 - 1e-9)
		expect(nearEnd.center).toBeCloseTo(to.center, -2)
		expect(nearEnd.span / to.span).toBeCloseTo(1, 3)
		for (const s of samples(200)) {
			const view = flight.at(s)
			expect(Number.isFinite(view.center)).toBe(true)
			expect(view.span).toBeGreaterThan(0)
		}
	})
})

describe("getFlightDurationMs", () => {
	test("is clamped to its bounds", () => {
		expect(getFlightDurationMs(0)).toBe(FLIGHT_MIN_MS)
		expect(getFlightDurationMs(1_000)).toBe(FLIGHT_MAX_MS)
	})

	test("grows with the path's length in between", () => {
		expect(getFlightDurationMs(6)).toBeGreaterThan(getFlightDurationMs(4))
	})
})
