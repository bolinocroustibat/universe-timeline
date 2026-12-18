import { describe, expect, test } from "bun:test"
import {
	EVENT_IMPORTANCE_MAX_VIEW_SPAN_YEARS,
	EVENT_IMPORTANCES,
} from "#lib/constants/index.js"
import { ZOOM_SCALES } from "#lib/constants/zoom.js"
import type { EventImportance, PointEvent } from "#lib/types/index.js"
import { isEventShownAtViewSpan } from "#lib/utils/eventImportance.js"

function event(importance: EventImportance): PointEvent {
	return {
		id: 1,
		importance,
		date: 1000,
		dateUncertainty: null,
		name: { en: "", fr: "" },
		description: { en: "", fr: "" },
	}
}

const widestSpan = ZOOM_SCALES[0].viewportYearSpan

describe("isEventShownAtViewSpan", () => {
	test("tier 1 is shown at every zoom", () => {
		for (const scale of ZOOM_SCALES) {
			expect(isEventShownAtViewSpan(event(1), scale.viewportYearSpan)).toBe(
				true,
			)
		}
	})

	test("tiers 2 to 4 are hidden in the widest view", () => {
		expect(isEventShownAtViewSpan(event(2), widestSpan)).toBe(false)
		expect(isEventShownAtViewSpan(event(3), widestSpan)).toBe(false)
		expect(isEventShownAtViewSpan(event(4), widestSpan)).toBe(false)
	})

	test("a tier is shown up to its threshold, not wider", () => {
		for (const importance of EVENT_IMPORTANCES) {
			const threshold = EVENT_IMPORTANCE_MAX_VIEW_SPAN_YEARS[importance]
			if (!Number.isFinite(threshold)) continue
			expect(isEventShownAtViewSpan(event(importance), threshold)).toBe(true)
			expect(isEventShownAtViewSpan(event(importance), threshold * 1.01)).toBe(
				false,
			)
		}
	})

	test("lower tiers appear no later than higher ones", () => {
		for (let i = 1; i < EVENT_IMPORTANCES.length; i++) {
			expect(
				EVENT_IMPORTANCE_MAX_VIEW_SPAN_YEARS[EVENT_IMPORTANCES[i - 1]],
			).toBeGreaterThanOrEqual(
				EVENT_IMPORTANCE_MAX_VIEW_SPAN_YEARS[EVENT_IMPORTANCES[i]],
			)
		}
	})
})
