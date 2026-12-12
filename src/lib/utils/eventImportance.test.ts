import { describe, expect, test } from "bun:test"
import {
	EVENT_IMPORTANCE_MAX_VIEW_SPAN_YEARS,
	EVENT_IMPORTANCES,
} from "#lib/constants/index.js"
import { ZOOM_SCALES } from "#lib/constants/zoom.js"
import type { EventImportance, PointEvent } from "#lib/types/index.js"
import { isEventShownAtViewSpan } from "#lib/utils/eventImportance.js"

function event(importance?: EventImportance): PointEvent {
	return {
		id: 1,
		date: 1000,
		dateUncertainty: null,
		...(importance === undefined ? {} : { importance }),
		name: { en: "", fr: "" },
		description: { en: "", fr: "" },
	}
}

const widestSpan = ZOOM_SCALES[0].viewportYearSpan

describe("isEventShownAtViewSpan", () => {
	test("an event without a tier is shown at every zoom", () => {
		for (const scale of ZOOM_SCALES) {
			expect(isEventShownAtViewSpan(event(), scale.viewportYearSpan)).toBe(true)
		}
	})

	test("tier 1 is shown at every zoom", () => {
		expect(EVENT_IMPORTANCE_MAX_VIEW_SPAN_YEARS[1]).toBeGreaterThanOrEqual(
			widestSpan,
		)
		expect(isEventShownAtViewSpan(event(1), widestSpan)).toBe(true)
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
