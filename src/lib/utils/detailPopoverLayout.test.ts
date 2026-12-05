import { describe, expect, test } from "bun:test"
import { getTopAnchoredDetailPopoverLayout } from "#lib/utils/detailPopoverLayout.js"

const base = { anchorX: 500, popoverWidth: 280, viewportWidth: 1000 }

describe("getTopAnchoredDetailPopoverLayout", () => {
	test("goes above the anchor when it fits there", () => {
		const layout = getTopAnchoredDetailPopoverLayout({
			...base,
			anchorTop: 300,
			anchorBottom: 350,
			zoneTop: 0,
			estimatedPopoverHeight: 200,
		})
		expect(layout.placement).toBe("above")
	})

	test("falls back below when there is not enough room above", () => {
		const layout = getTopAnchoredDetailPopoverLayout({
			...base,
			anchorTop: 50,
			anchorBottom: 100,
			zoneTop: 0,
			estimatedPopoverHeight: 200,
		})
		expect(layout.placement).toBe("below")
	})
})
