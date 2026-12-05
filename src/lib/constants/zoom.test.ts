import { describe, expect, test } from "bun:test"
import {
	DEFAULT_ZOOM_LEVEL,
	getZoomScale,
	MAX_ZOOM_LEVEL,
} from "#lib/constants/index.js"

describe("getZoomScale", () => {
	test("returns the scale of an existing level", () => {
		expect(getZoomScale(3).level).toBe(3)
		expect(getZoomScale(MAX_ZOOM_LEVEL).level).toBe(MAX_ZOOM_LEVEL)
	})

	test("falls back to the default level for a missing one", () => {
		expect(getZoomScale(0).level).toBe(DEFAULT_ZOOM_LEVEL)
		expect(getZoomScale(MAX_ZOOM_LEVEL + 1).level).toBe(DEFAULT_ZOOM_LEVEL)
	})
})
