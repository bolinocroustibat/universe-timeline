import { describe, expect, test } from "bun:test"
import {
	WHEEL_GESTURE_IDLE_MS,
	WHEEL_ZOOM_COOLDOWN_MS,
} from "#lib/constants/index.js"
import {
	createWheelZoomState,
	normalizeWheelDelta,
	stepWheelZoom,
	type WheelZoomState,
} from "#lib/utils/wheelZoom.js"

const STEP = 90

/** Feeds events (delta, time) and returns the total level change. */
function run(events: Array<[number, number]>): number {
	let state: WheelZoomState = createWheelZoomState()
	let total = 0
	for (const [delta, time] of events) {
		const result = stepWheelZoom(state, delta, time, STEP)
		state = result.state
		total += result.levelChange
	}
	return total
}

describe("stepWheelZoom", () => {
	test("a lone mouse notch zooms one level at once", () => {
		expect(run([[100, 0]])).toBe(-1)
		expect(run([[-4, 0]])).toBe(1)
	})

	test("spaced notches each zoom one level", () => {
		const gap = WHEEL_GESTURE_IDLE_MS + 1
		expect(
			run([
				[-100, 0],
				[-100, gap],
				[-100, 2 * gap],
			]),
		).toBe(3)
	})

	test("a long trackpad swipe zooms a few levels, not all of them", () => {
		// 60 events of 10px, 16ms apart: ~1s and 600px of delta
		const swipe = Array.from(
			{ length: 60 },
			(_, i) => [10, i * 16] as [number, number],
		)
		const levels = -run(swipe)
		expect(levels).toBeGreaterThanOrEqual(4)
		expect(levels).toBeLessThanOrEqual(8)
	})

	test("levels within a gesture are at least the cooldown apart", () => {
		// Huge deltas every 10ms for 100ms: only the first event may step
		const burst = Array.from(
			{ length: 10 },
			(_, i) => [500, i * 10] as [number, number],
		)
		expect(-run(burst)).toBe(1 + Math.floor(90 / WHEEL_ZOOM_COOLDOWN_MS))
	})

	test("reversing direction restarts the count", () => {
		expect(
			run([
				[10, 0], // new gesture: zooms out
				[60, 50],
				[-60, 66], // reversed: the count starts over at -60, not 0
				[-40, 166], // -100 past the step and the cooldown: zooms in
			]),
		).toBe(0)
	})

	test("ignores zero and non-finite deltas", () => {
		expect(run([[0, 0]])).toBe(0)
		expect(run([[Number.NaN, 0]])).toBe(0)
	})
})

describe("normalizeWheelDelta", () => {
	test("converts lines and pages to pixels", () => {
		expect(normalizeWheelDelta(3, 0)).toBe(3)
		expect(normalizeWheelDelta(3, 1)).toBe(48)
		expect(normalizeWheelDelta(1, 2)).toBe(800)
	})
})
