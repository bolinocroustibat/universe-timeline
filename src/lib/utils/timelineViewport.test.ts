import { describe, expect, test } from "bun:test"
import {
	TIME_CONSTANTS,
	TIMELINE_EDGE_PADDING_RATIO,
	ZOOM_SCALES,
} from "#lib/constants/index.js"
import {
	canPanEarlier,
	canPanLater,
	clampLeftEdgeOffset,
	getAnchoredLeftEdgeOffset,
	getCenteredLeftEdgeOffset,
	getEdgePaddingYears,
} from "#lib/utils/timelineViewport.js"

const TOTAL_SPAN = TIME_CONSTANTS.END_YEAR - TIME_CONSTANTS.START_YEAR

describe("clampLeftEdgeOffset", () => {
	const span = 1_000
	const padding = getEdgePaddingYears(span)

	test("keeps the start and the present a margin inside the screen", () => {
		expect(clampLeftEdgeOffset(-10_000, span)).toBe(-padding)
		expect(clampLeftEdgeOffset(TOTAL_SPAN, span)).toBe(
			TOTAL_SPAN - span + padding,
		)
		expect(clampLeftEdgeOffset(500, span)).toBe(500)
	})

	test("falls back to the start for non-finite offsets", () => {
		expect(clampLeftEdgeOffset(Number.NaN, span)).toBe(-padding)
		expect(clampLeftEdgeOffset(Number.POSITIVE_INFINITY, span)).toBe(-padding)
	})

	test("the margin is the same share of the screen at every zoom", () => {
		expect(getEdgePaddingYears(1_000)).toBe(1_000 * TIMELINE_EDGE_PADDING_RATIO)
		expect(getEdgePaddingYears(1e9)).toBe(1e9 * TIMELINE_EDGE_PADDING_RATIO)
	})
})

describe("canPanEarlier / canPanLater", () => {
	test("stop at the margins", () => {
		const span = 1_000
		const padding = getEdgePaddingYears(span)
		expect(canPanEarlier(-padding, span)).toBe(false)
		expect(canPanEarlier(0, span)).toBe(true)
		expect(canPanLater(TOTAL_SPAN - span + padding, span)).toBe(false)
		expect(canPanLater(TOTAL_SPAN - span, span)).toBe(true)
	})

	test("the whole timeline fits at zoom level 1, with nothing to pan", () => {
		const span = ZOOM_SCALES[0]?.viewportYearSpan ?? 0
		const offset = clampLeftEdgeOffset(0, span)
		expect(canPanEarlier(offset, span)).toBe(false)
		expect(canPanLater(offset, span)).toBe(false)
	})
})

describe("getAnchoredLeftEdgeOffset", () => {
	test("keeps the year at its place on the screen", () => {
		const span = 1_000_000
		const year = -100_000_000
		const offset = getAnchoredLeftEdgeOffset(year, 0.8, span)
		expect(TIME_CONSTANTS.START_YEAR + offset + span * 0.8).toBe(year)
	})

	test("is clamped to the start of the timeline", () => {
		const span = 1_000_000
		expect(
			getAnchoredLeftEdgeOffset(TIME_CONSTANTS.START_YEAR, 0.9, span),
		).toBeCloseTo(-getEdgePaddingYears(span))
	})
})

describe("getCenteredLeftEdgeOffset", () => {
	test("puts the year at the centre of the screen", () => {
		const span = 1_000_000
		const center = -100_000_000
		const offset = getCenteredLeftEdgeOffset(center, span)
		expect(TIME_CONSTANTS.START_YEAR + offset + span / 2).toBe(center)
	})

	test("is clamped to the start of the timeline", () => {
		const span = ZOOM_SCALES[0]?.viewportYearSpan ?? 0
		expect(
			getCenteredLeftEdgeOffset(TIME_CONSTANTS.START_YEAR, span),
		).toBeCloseTo(-getEdgePaddingYears(span))
	})
})
