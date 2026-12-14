import { describe, expect, test } from "bun:test"
import {
	CSS_PX_PER_CM,
	formatTimelineScale,
	getTimelineScaleBar,
} from "#lib/utils/scaleFormat.js"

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
