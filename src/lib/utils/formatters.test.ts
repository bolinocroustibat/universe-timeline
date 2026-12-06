import { describe, expect, test } from "bun:test"
import {
	CSS_PX_PER_CM,
	formatDate,
	formatGeologicalPeriodSpan,
	formatTimelineScale,
	formatUncertaintyMargin,
	getTimelineScaleBar,
} from "#lib/utils/formatters.js"

const perPixel = (yearsPerCm: number) => yearsPerCm / CSS_PX_PER_CM

describe("formatTimelineScale", () => {
	test("uses the largest fitting unit, rounded to 2 significant digits", () => {
		expect(formatTimelineScale(perPixel(147_600_000), "fr")).toBe(
			"1 cm ≈ 150 millions d'années",
		)
		expect(formatTimelineScale(perPixel(147_600_000), "en")).toBe(
			"1 cm ≈ 150 million years",
		)
	})

	test("handles French singular below 2", () => {
		expect(formatTimelineScale(perPixel(1_500_000_000), "fr")).toBe(
			"1 cm ≈ 1,5 milliard d'années",
		)
		expect(formatTimelineScale(perPixel(1_000_000), "fr")).toBe(
			"1 cm ≈ 1 million d'années",
		)
	})

	test("writes years below a million in digits, with the locale's grouping", () => {
		expect(formatTimelineScale(perPixel(21_000), "fr")).toBe(
			"1 cm ≈ 21 000 ans",
		)
		expect(formatTimelineScale(perPixel(450_000), "en")).toBe(
			"1 cm ≈ 450,000 years",
		)
		expect(formatTimelineScale(perPixel(2_500), "fr")).toBe("1 cm ≈ 2 500 ans")
		expect(formatTimelineScale(perPixel(29.5), "en")).toBe("1 cm ≈ 30 years")
	})

	test("returns an empty string for an unknown scale", () => {
		expect(formatTimelineScale(0, "fr")).toBe("")
		expect(formatTimelineScale(Number.NaN, "fr")).toBe("")
	})
})

describe("getTimelineScaleBar", () => {
	test("picks the roundest duration that fits, and its width", () => {
		// 1px = 1 Myr: up to 120 Myr fits, the roundest is 100 Myr
		expect(getTimelineScaleBar(1_000_000, "en")).toEqual({
			years: 100_000_000,
			widthPx: 100,
			label: "100 million years",
		})
		// 1px = 3 years: up to 360 years, the roundest is 200 years
		expect(getTimelineScaleBar(3, "fr")).toEqual({
			years: 200,
			widthPx: 200 / 3,
			label: "200 ans",
		})
		expect(getTimelineScaleBar(10_000_000, "fr")?.label).toBe(
			"1 milliard d'années",
		)
	})

	test("is null for an unknown scale", () => {
		expect(getTimelineScaleBar(0)).toBeNull()
		expect(getTimelineScaleBar(Number.NaN)).toBeNull()
	})
})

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
		expect(formatDate(1929, "fr")).toBe("1929 ap. J.-C.")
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

describe("formatGeologicalPeriodSpan", () => {
	test("gives both bounds in one unit, with their margins", () => {
		const span = {
			start: -443_800_000,
			startUncertainty: 1_500_000,
			end: -419_620_000,
			endUncertainty: 0,
			presentYear: 2026,
		}
		expect(formatGeologicalPeriodSpan(span)).toBe(
			"443.8 ± 0.75 – 419.62 million years ago",
		)
		expect(formatGeologicalPeriodSpan({ ...span, locale: "fr" })).toBe(
			"il y a 443,8 ± 0,75 – 419,62 millions d'années",
		)
	})

	test("gives each bound its unit when they differ, and today for the present", () => {
		expect(
			formatGeologicalPeriodSpan({
				start: -2_578_000,
				startUncertainty: 0,
				end: -9_700,
				endUncertainty: 0,
				presentYear: 2026,
			}),
		).toBe("2.58 million – 11,700 years ago")
		expect(
			formatGeologicalPeriodSpan({
				start: -9_700,
				startUncertainty: 0,
				end: 2026,
				endUncertainty: 0,
				presentYear: 2026,
				locale: "fr",
			}),
		).toBe("il y a 11\u202f700 ans – aujourd'hui")
	})
})
