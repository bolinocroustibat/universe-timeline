import { describe, expect, test } from "bun:test"
import {
	CSS_PX_PER_CM,
	formatDate,
	formatTimelineScale,
	formatUncertaintyMargin,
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

	test("groups longer years", () => {
		expect(formatDate(-30_500, "en")).toBe("30,500 BCE")
		expect(formatDate(-30_500, "fr")).toBe("30 500 av. J.-C.")
	})
})
