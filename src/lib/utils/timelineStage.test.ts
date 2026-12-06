import { describe, expect, test } from "bun:test"
import {
	PERIODS_BAND_HEIGHT_RATIO,
	STAGE_AXIS_PX,
	STAGE_GAP_PX,
	TIMELINE_AXIS_BOTTOM_PX,
} from "#lib/constants/index.js"
import { computeTimelineStage } from "#lib/utils/timelineStage.js"

describe("computeTimelineStage", () => {
	const contentHeight = 600
	const bottom = TIMELINE_AXIS_BOTTOM_PX - STAGE_AXIS_PX
	const height = contentHeight - bottom - STAGE_GAP_PX

	test("without periods, piles reach the whole stage everywhere", () => {
		const stage = computeTimelineStage({
			contentHeight,
			periodsStartYear: null,
			leftEdgeYear: 0,
			yearsPerPixel: 1,
		})
		expect(stage.height).toBe(height)
		expect(stage.periodsBandHeight).toBe(0)
		expect(stage.openCeiling).toBe(height)
		expect(stage.ceilingUnderPeriods).toBe(height)
		expect(stage.periodsStartX).toBe(Number.POSITIVE_INFINITY)
	})

	test("under the periods band, piles stop a gap below it", () => {
		const stage = computeTimelineStage({
			contentHeight,
			periodsStartYear: -4_000,
			leftEdgeYear: -10_000,
			yearsPerPixel: 10,
		})
		const band = height * PERIODS_BAND_HEIGHT_RATIO
		expect(stage.periodsBandHeight).toBeCloseTo(band, 5)
		expect(stage.openCeiling).toBe(height)
		expect(stage.ceilingUnderPeriods).toBeCloseTo(
			height - band - STAGE_GAP_PX,
			5,
		)
		expect(stage.periodsStartX).toBe(600)
	})

	test("never gives negative heights in a tiny window", () => {
		const stage = computeTimelineStage({
			contentHeight: 10,
			periodsStartYear: 0,
			leftEdgeYear: 0,
			yearsPerPixel: 1,
		})
		expect(stage.height).toBe(0)
		expect(stage.ceilingUnderPeriods).toBe(0)
	})
})
