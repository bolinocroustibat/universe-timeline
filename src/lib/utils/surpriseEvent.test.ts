import { describe, expect, test } from "bun:test"
import type { PointEvent } from "#lib/types/index.js"
import { pickSurpriseEvent } from "#lib/utils/surpriseEvent.js"

function event(id: number): PointEvent {
	return {
		id,
		importance: 1,
		date: 1000,
		dateUncertainty: 10,
		name: { en: "", fr: "" },
		description: { en: "", fr: "" },
	}
}

const events = [event(1), event(2), event(3)]

describe("pickSurpriseEvent", () => {
	test("draws among the events not drawn yet", () => {
		const picked = pickSurpriseEvent(events, new Set([1, 2]), null, () => 0)
		expect(picked?.event.id).toBe(3)
		expect([...(picked?.drawnIds ?? [])].sort()).toEqual([1, 2, 3])
	})

	test("never draws the open event", () => {
		for (const r of [0, 0.5, 0.999]) {
			expect(
				pickSurpriseEvent(events, new Set(), 2, () => r)?.event.id,
			).not.toBe(2)
		}
	})

	test("fills the bag again once every event has been drawn", () => {
		const picked = pickSurpriseEvent(events, new Set([1, 2, 3]), 1, () => 0)
		expect(picked?.event.id).toBe(2)
		expect([...(picked?.drawnIds ?? [])]).toEqual([2])
	})

	test("stays in the bag when random returns 1", () => {
		expect(pickSurpriseEvent(events, new Set(), null, () => 1)?.event.id).toBe(
			3,
		)
	})

	test("draws nothing without another event", () => {
		expect(pickSurpriseEvent([], new Set(), null)).toBeNull()
		expect(pickSurpriseEvent([event(1)], new Set(), 1)).toBeNull()
	})
})
