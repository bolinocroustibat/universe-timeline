import { describe, expect, test } from "bun:test"
import { getNeatlineSegments } from "#lib/utils/timelineNeatline.js"

const base = {
	leftEdgeYear: 0,
	yearsPerPixel: 1,
	majorTickInterval: 100,
	viewportWidth: 500,
	startYear: -1000,
	endYear: 1000,
}

describe("getNeatlineSegments", () => {
	test("inks every other major interval", () => {
		expect(getNeatlineSegments(base)).toEqual([
			{ x: 100, width: 100 },
			{ x: 300, width: 100 },
		])
	})

	test("keeps each segment's colour while panning", () => {
		const panned = getNeatlineSegments({ ...base, leftEdgeYear: 150 })
		// The interval 100–200 is still inked, cut by the left edge
		expect(panned[0]).toEqual({ x: 0, width: 50 })
		expect(panned[1]).toEqual({ x: 150, width: 100 })
	})

	test("inks odd intervals before year 0 too", () => {
		const segments = getNeatlineSegments({ ...base, leftEdgeYear: -300 })
		// -300..-200 is interval -3 (odd), -100..0 is interval -1 (odd)
		expect(segments.slice(0, 2)).toEqual([
			{ x: 0, width: 100 },
			{ x: 200, width: 100 },
		])
	})

	test("graduates nothing outside the timeline's bounds", () => {
		const segments = getNeatlineSegments({ ...base, endYear: 350 })
		expect(segments).toEqual([
			{ x: 100, width: 100 },
			{ x: 300, width: 50 },
		])
	})
})
