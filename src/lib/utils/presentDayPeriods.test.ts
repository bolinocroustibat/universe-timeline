import { describe, expect, test } from "bun:test"
import { extendPresentDayPeriods } from "#lib/utils/presentDayPeriods.js"

describe("extendPresentDayPeriods", () => {
	test("extends periods ending in the Common Era up to the present year", () => {
		const [period] = extendPresentDayPeriods(
			[{ start: -11_700, end: 2015, duration: 13_715 }],
			2026,
		)

		expect(period.end).toBe(2026)
		expect(period.duration).toBe(13_726)
		expect(period.start).toBe(-11_700)
	})

	test("leaves past periods untouched", () => {
		const past = { start: -2_580_000, end: -11_700, duration: 2_568_300 }

		expect(extendPresentDayPeriods([past], 2026)[0]).toBe(past)
	})

	test("never shortens a period ending at or after the present year", () => {
		const period = { start: -11_700, end: 2030, duration: 13_730 }

		expect(extendPresentDayPeriods([period], 2026)[0]).toBe(period)
	})
})
