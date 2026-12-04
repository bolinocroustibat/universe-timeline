import { describe, expect, test } from "bun:test"
import {
	DETAIL_POPOVER_GAP,
	getBottomAnchoredDetailPopoverLayout,
	getTopAnchoredDetailPopoverLayout,
} from "#lib/utils/detailPopoverLayout.js"

const base = { anchorX: 500, popoverWidth: 280, viewportWidth: 1000 }

describe("getBottomAnchoredDetailPopoverLayout", () => {
	test("goes above the card when it fits there", () => {
		const layout = getBottomAnchoredDetailPopoverLayout({
			...base,
			anchorTopFromBottom: 100,
			anchorBottomFromBottom: 50,
			zoneHeight: 400,
			estimatedPopoverHeight: 200,
		})
		expect(layout.placement).toBe("above")
		expect(layout.availableHeight).toBe(300 - DETAIL_POPOVER_GAP)
	})

	test("goes below when only the space below fits", () => {
		const layout = getBottomAnchoredDetailPopoverLayout({
			...base,
			anchorTopFromBottom: 350,
			anchorBottomFromBottom: 300,
			zoneHeight: 400,
			estimatedPopoverHeight: 200,
		})
		expect(layout.placement).toBe("below")
	})

	test("takes the roomier side when it fits on neither", () => {
		// 150px above the card, 100px below it, popover needs 200px
		const layout = getBottomAnchoredDetailPopoverLayout({
			...base,
			anchorTopFromBottom: 150,
			anchorBottomFromBottom: 100,
			zoneHeight: 300,
			estimatedPopoverHeight: 200,
		})
		expect(layout.placement).toBe("above")
		expect(layout.availableHeight).toBe(150 - DETAIL_POPOVER_GAP)
	})
})

describe("getTopAnchoredDetailPopoverLayout", () => {
	test("without a zone bottom, falls back below as before", () => {
		const layout = getTopAnchoredDetailPopoverLayout({
			...base,
			anchorTop: 50,
			anchorBottom: 100,
			zoneTop: 0,
			estimatedPopoverHeight: 200,
		})
		expect(layout.placement).toBe("below")
		expect(layout.availableHeight).toBeUndefined()
	})
})
