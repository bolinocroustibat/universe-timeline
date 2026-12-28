import { describe, expect, test } from "bun:test"
import {
	FLIGHT_FIT_RATIO,
	getZoomScale,
	MAX_ZOOM_LEVEL,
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
	getFitZoomLevel,
	getNearestZoomLevel,
	interpolateYearSpan,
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

describe("getNearestZoomLevel", () => {
	test("a level's own span gives that level", () => {
		for (const scale of ZOOM_SCALES) {
			expect(getNearestZoomLevel(scale.viewportYearSpan)).toBe(scale.level)
		}
	})

	test("between two levels, the nearer one on a log scale", () => {
		const [a, b] = [ZOOM_SCALES[4], ZOOM_SCALES[5]]
		const geometricMiddle = Math.sqrt(a.viewportYearSpan * b.viewportYearSpan)
		expect(getNearestZoomLevel(geometricMiddle * 1.01)).toBe(a.level)
		expect(getNearestZoomLevel(geometricMiddle * 0.99)).toBe(b.level)
	})
})

describe("interpolateYearSpan", () => {
	test("goes from one span to the other", () => {
		expect(interpolateYearSpan(1000, 10, 0)).toBe(1000)
		expect(interpolateYearSpan(1000, 10, 1)).toBeCloseTo(10)
	})

	test("halfway is the geometric middle, not the arithmetic one", () => {
		expect(interpolateYearSpan(1000, 10, 0.5)).toBeCloseTo(100)
	})
})

describe("getFitZoomLevel", () => {
	const range = (start: number, end: number) => ({
		start,
		end,
		center: (start + end) / 2,
	})

	test("lands a one-year event on the deepest level", () => {
		expect(getFitZoomLevel(range(1969, 1969))).toBe(MAX_ZOOM_LEVEL)
	})

	test("takes the deepest level that holds the event's dates", () => {
		const extent = 40_000_000
		const level = getFitZoomLevel(range(-100_000_000, -100_000_000 + extent))
		const span = getZoomScale(level).viewportYearSpan
		expect(span * FLIGHT_FIT_RATIO).toBeGreaterThanOrEqual(extent)
		if (level < MAX_ZOOM_LEVEL) {
			expect(
				getZoomScale(level + 1).viewportYearSpan * FLIGHT_FIT_RATIO,
			).toBeLessThan(extent)
		}
	})

	test("keeps the widest level for an event wider than the screen", () => {
		expect(getFitZoomLevel(range(-13_800_000_000, 0))).toBe(
			ZOOM_SCALES[0].level,
		)
	})
})
