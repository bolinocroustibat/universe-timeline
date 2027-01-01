import { describe, expect, test } from "bun:test"
import { KEYBOARD_ZOOM_REPEAT_MS } from "#lib/constants/index.js"
import {
	getKeyboardZoomStep,
	shouldKeyboardZoom,
} from "#lib/utils/keyboardZoom.js"

describe("getKeyboardZoomStep", () => {
	test("up arrow, + and = zoom in", () => {
		for (const key of ["ArrowUp", "+", "="]) {
			expect(getKeyboardZoomStep(key)).toBe(1)
		}
	})

	test("down arrow, - and _ zoom out", () => {
		for (const key of ["ArrowDown", "-", "_"]) {
			expect(getKeyboardZoomStep(key)).toBe(-1)
		}
	})

	test("other keys do not zoom", () => {
		for (const key of ["ArrowLeft", "ArrowRight", "Escape", "a", " "]) {
			expect(getKeyboardZoomStep(key)).toBeNull()
		}
	})
})

describe("shouldKeyboardZoom", () => {
	test("a first press zooms at once", () => {
		expect(shouldKeyboardZoom(false, 1000, 990)).toBe(true)
	})

	test("a held key's repeat waits for the previous level to glide", () => {
		expect(
			shouldKeyboardZoom(true, 1000, 1000 - KEYBOARD_ZOOM_REPEAT_MS + 1),
		).toBe(false)
		expect(shouldKeyboardZoom(true, 1000, 1000 - KEYBOARD_ZOOM_REPEAT_MS)).toBe(
			true,
		)
	})
})
