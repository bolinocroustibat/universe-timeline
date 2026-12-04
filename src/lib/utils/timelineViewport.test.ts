import { describe, expect, test } from "bun:test"
import { TIME_CONSTANTS } from "#lib/constants/index.js"
import {
	clampLeftEdgeOffset,
	computeCenteredLeftEdgeOffset,
} from "#lib/utils/timelineViewport.js"

const TOTAL_SPAN = TIME_CONSTANTS.END_YEAR - TIME_CONSTANTS.START_YEAR

describe("clampLeftEdgeOffset", () => {
	test("clamps to the timeline bounds", () => {
		expect(clampLeftEdgeOffset(-10, 1_000)).toBe(0)
		expect(clampLeftEdgeOffset(TOTAL_SPAN, 1_000)).toBe(TOTAL_SPAN - 1_000)
		expect(clampLeftEdgeOffset(500, 1_000)).toBe(500)
	})

	test("returns 0 for non-finite offsets", () => {
		expect(clampLeftEdgeOffset(Number.NaN, 1_000)).toBe(0)
		expect(clampLeftEdgeOffset(Number.POSITIVE_INFINITY, 1_000)).toBe(0)
	})
})

describe("computeCenteredLeftEdgeOffset", () => {
	test("stays finite with a zero-width viewport", () => {
		const offset = computeCenteredLeftEdgeOffset(
			0,
			0,
			Number.POSITIVE_INFINITY,
			1_000,
		)

		expect(Number.isFinite(offset)).toBe(true)
	})
})
