import { describe, expect, test } from "bun:test"
import { pinchLevelChange } from "#lib/utils/touchPinch.js"

describe("pinchLevelChange", () => {
	test("no change until the spread reaches a whole step", () => {
		expect(pinchLevelChange(100, 100, 1.5)).toBe(0)
		expect(pinchLevelChange(100, 149, 1.5)).toBe(0)
		expect(pinchLevelChange(100, 101, 1.5)).toBe(0)
	})

	test("spreading the fingers zooms in, one level per step", () => {
		expect(pinchLevelChange(100, 150, 1.5)).toBe(1)
		expect(pinchLevelChange(100, 225, 1.5)).toBe(2)
	})

	test("bringing them together zooms out", () => {
		expect(pinchLevelChange(150, 100, 1.5)).toBe(-1)
		expect(pinchLevelChange(225, 99, 1.5)).toBe(-2)
		expect(Object.is(pinchLevelChange(100, 99, 1.5), 0)).toBe(true)
	})

	test("no change for degenerate distances or ratios", () => {
		expect(pinchLevelChange(0, 100, 1.5)).toBe(0)
		expect(pinchLevelChange(100, 0, 1.5)).toBe(0)
		expect(pinchLevelChange(100, 300, 1)).toBe(0)
	})
})
