import { describe, expect, test } from "bun:test"
import {
	formatDate,
	formatDateRange,
	formatUncertaintyMargin,
	pickSharedYearUnit,
	pickYearUnit,
} from "#lib/utils/yearFormat.js"

describe("formatUncertaintyMargin", () => {
	test("keeps one decimal for an odd small uncertainty", () => {
		expect(formatUncertaintyMargin(2.5, "en")).toBe("2.5")
		expect(formatUncertaintyMargin(2.5, "fr")).toBe("2,5")
	})

	test("formats whole margins like dates, without era", () => {
		expect(formatUncertaintyMargin(5, "en")).toBe("5")
		expect(formatUncertaintyMargin(250_000_000, "en")).toBe("250 million")
	})

	test("keeps the thousands separator of a duration under 10,000", () => {
		expect(formatUncertaintyMargin(1_500, "en")).toBe("1,500")
	})
})

describe("formatDate", () => {
	test("writes years under 10,000 without thousands separator", () => {
		expect(formatDate(1929, "en")).toBe("1929 CE")
		expect(formatDate(1929, "fr")).toBe("1929 apr. J.-C.")
		expect(formatDate(-3300, "en")).toBe("3300 BCE")
		expect(formatDate(-5000, "en", false)).toBe("-5000")
	})

	test("abbreviates large years in billions or millions, up to 3 decimals", () => {
		expect(formatDate(-538_800_000, "en")).toBe("538.8 million BCE")
		expect(formatDate(-13_787_000_000, "en")).toBe("13.787 billion BCE")
		expect(formatDate(-4_540_000_000, "fr")).toBe("4,54 milliards av. J.-C.")
		expect(formatDate(-1_500_000_000, "fr")).toBe("1,5 milliard av. J.-C.")
		expect(formatDate(-2_900_000_000, "en", false)).toBe("-2.9 billion")
		expect(formatDate(-250_000_000, "en", false)).toBe("-250 million")
	})

	test("never rounds a large year into another one", () => {
		// 380,000 years after the Big Bang: not 13.787 billion
		expect(formatDate(-13_786_620_000, "en")).toBe("13,786.62 million BCE")
		// Not a whole number of thousands: stays in full
		expect(formatDate(-2_466_411_833, "en")).toBe("2,466,411,833 BCE")
	})

	test("groups longer years", () => {
		expect(formatDate(-30_500, "en")).toBe("30,500 BCE")
		expect(formatDate(-30_500, "fr")).toBe("30 500 av. J.-C.")
	})
})

describe("pickYearUnit / pickSharedYearUnit", () => {
	test("exact keeps a year in the unit where 3 decimals lose nothing", () => {
		expect(pickYearUnit(-13_787_000_000, true)).toBe("billion")
		expect(pickYearUnit(-13_786_630_000, true)).toBe("million")
		expect(pickYearUnit(-13_786_630_000)).toBe("billion")
		expect(pickYearUnit(-2_466_411_833, true)).toBe("year")
	})

	test("bounds share the smaller unit, unless only some read in a unit", () => {
		expect(pickSharedYearUnit([-13_787_000_000, -13_786_630_000], true)).toBe(
			"million",
		)
		expect(pickSharedYearUnit([-4_100_000_000, -3_800_000_000])).toBe("billion")
		expect(pickSharedYearUnit([1939, 1945])).toBe("year")
		expect(pickSharedYearUnit([-2_580_000, -11_700])).toBeNull()
	})
})

describe("formatDateRange", () => {
	test("writes the shared unit and era once (photon epoch)", () => {
		const span = {
			start: -13_787_000_000,
			end: -13_786_630_000,
			endApprox: true,
		}
		expect(formatDateRange(span)).toBe("13,787 – ≈ 13,786.63 million BCE")
		expect(formatDateRange({ ...span, locale: "fr" })).toBe(
			"13\u202f787 – ≈ 13\u202f786,63 millions av. J.-C.",
		)
	})

	test("shares the era of plain years, and billions when both bounds have them", () => {
		expect(formatDateRange({ start: 1939, end: 1945 })).toBe("1939 – 1945 CE")
		expect(
			formatDateRange({
				start: -4_100_000_000,
				end: -3_800_000_000,
				startApprox: true,
				endApprox: true,
				locale: "fr",
			}),
		).toBe("≈ 4,1 – ≈ 3,8 milliards av. J.-C.")
		expect(
			formatDateRange({
				start: -1_200_000_000,
				end: -1_500_000_000,
				locale: "fr",
			}),
		).toBe("1,2 – 1,5 milliard av. J.-C.")
	})

	test("keeps each bound's unit or era when they differ", () => {
		expect(formatDateRange({ start: -1_500_000, end: -5_000 })).toBe(
			"1.5 million – 5000 BCE",
		)
		expect(formatDateRange({ start: -500, end: 500, locale: "fr" })).toBe(
			"500 av. J.-C. – 500 apr. J.-C.",
		)
	})
})
