import { describe, expect, test } from "bun:test"
import {
	TIME_CONSTANTS,
	TIMELINE_NAVIGATOR_THUMB_MIN_WIDTH_PX,
} from "#lib/constants/index.js"
import {
	computeNavigatorThumb,
	getTimelineTotalSpan,
	thumbLeftXToLeftEdgeYear,
} from "#lib/utils/timelineNavigator.js"
import { getEdgePaddingYears } from "#lib/utils/timelineViewport.js"

const TRACK = 1440

describe("computeNavigatorThumb", () => {
	test("covers the whole track when the whole timeline is visible", () => {
		const thumb = computeNavigatorThumb(
			TIME_CONSTANTS.START_YEAR,
			TIME_CONSTANTS.END_YEAR,
			TRACK,
		)
		expect(thumb).toEqual({ leftX: 0, width: TRACK, centerX: TRACK / 2 })
	})

	test("zoomed in at the present day, stays visible inside the track", () => {
		const padding = getEdgePaddingYears(1_000)
		const thumb = computeNavigatorThumb(
			TIME_CONSTANTS.END_YEAR - 1_000 + padding,
			TIME_CONSTANTS.END_YEAR + padding,
			TRACK,
		)
		expect(thumb.width).toBe(TIMELINE_NAVIGATOR_THUMB_MIN_WIDTH_PX)
		expect(thumb.leftX + thumb.width).toBe(TRACK)
	})

	test("zoomed in at the Big Bang, stays visible inside the track", () => {
		const padding = getEdgePaddingYears(1_000)
		const thumb = computeNavigatorThumb(
			TIME_CONSTANTS.START_YEAR - padding,
			TIME_CONSTANTS.START_YEAR - padding + 1_000,
			TRACK,
		)
		expect(thumb.leftX).toBe(0)
		expect(thumb.width).toBe(TIMELINE_NAVIGATOR_THUMB_MIN_WIDTH_PX)
	})
})

describe("thumbLeftXToLeftEdgeYear", () => {
	const span = 1_000

	test("the frame at the far right shows the end of the timeline", () => {
		const width = TIMELINE_NAVIGATOR_THUMB_MIN_WIDTH_PX
		expect(thumbLeftXToLeftEdgeYear(TRACK - width, width, TRACK, span)).toBe(
			TIME_CONSTANTS.END_YEAR - span + getEdgePaddingYears(span),
		)
	})

	test("the frame at the far left shows the Big Bang", () => {
		expect(thumbLeftXToLeftEdgeYear(0, 12, TRACK, span)).toBe(
			TIME_CONSTANTS.START_YEAR - getEdgePaddingYears(span),
		)
	})

	test("is the inverse of computeNavigatorThumb", () => {
		const leftEdge = TIME_CONSTANTS.START_YEAR + getTimelineTotalSpan() / 3
		const thumb = computeNavigatorThumb(leftEdge, leftEdge + span, TRACK)
		expect(
			thumbLeftXToLeftEdgeYear(thumb.leftX, thumb.width, TRACK, span),
		).toBeCloseTo(leftEdge, -1)
	})

	test("follows the plain track scale when the frame is not widened", () => {
		const bigSpan = getTimelineTotalSpan() / 4
		const thumb = computeNavigatorThumb(
			TIME_CONSTANTS.START_YEAR + bigSpan,
			TIME_CONSTANTS.START_YEAR + 2 * bigSpan,
			TRACK,
		)
		// Within a couple of pixels: only the edge margins shift it
		expect(Math.abs(thumb.leftX - TRACK / 4)).toBeLessThan(2)
		expect(thumb.width).toBeCloseTo(TRACK / 4, 6)
	})
})
