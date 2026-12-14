import { describe, expect, test } from "bun:test"
import {
	EVENT_Z_INDEX_BASE,
	EVENT_Z_INDEX_HOVERED,
	EVENT_Z_INDEX_SELECTED,
} from "#lib/constants/index.js"
import { DETAIL_POPOVER_Z_INDEX } from "#lib/utils/detailPopoverLayout.js"
import {
	AERIAL_MAX_DARKENING,
	type EventCardLayerState,
	getEventCardLayers,
} from "#lib/utils/eventCardLayers.js"

const atRest: EventCardLayerState = {
	isSelected: false,
	isHovered: false,
	isDimmed: false,
	hasDescription: true,
	lane: 0,
}

describe("getEventCardLayers", () => {
	test("a card at rest shares the base z-index, its talon behind every card", () => {
		const layers = getEventCardLayers(atRest)
		expect(layers.cardZIndex).toBe(EVENT_Z_INDEX_BASE)
		expect(layers.talonZIndex).toBeLessThan(EVENT_Z_INDEX_BASE)
	})

	test("a hovered card and its talon come to the front together", () => {
		const layers = getEventCardLayers({ ...atRest, isHovered: true })
		expect(layers.cardZIndex).toBe(EVENT_Z_INDEX_HOVERED)
		expect(layers.talonZIndex).toBe(EVENT_Z_INDEX_HOVERED)
	})

	test("a selected card unfolds above the popover layer, unless it has nothing to unfold", () => {
		expect(getEventCardLayers({ ...atRest, isSelected: true }).cardZIndex).toBe(
			DETAIL_POPOVER_Z_INDEX,
		)
		const bare = getEventCardLayers({
			...atRest,
			isSelected: true,
			hasDescription: false,
		})
		expect(bare.cardZIndex).toBe(EVENT_Z_INDEX_SELECTED)
		expect(bare.talonZIndex).toBe(EVENT_Z_INDEX_SELECTED)
	})

	test("cards further back in the pile darken, never beyond the maximum", () => {
		const brightness = (lane: number): number =>
			Number(
				getEventCardLayers({ ...atRest, lane }).cardFilter.match(
					/brightness\((.+)\)/,
				)?.[1],
			)
		expect(brightness(0)).toBe(1)
		expect(brightness(3)).toBeLessThan(brightness(1))
		expect(brightness(1000)).toBeCloseTo(1 - AERIAL_MAX_DARKENING, 3)
	})

	test("hovered, selected and dimmed cards keep their paper as is", () => {
		for (const state of [
			{ isHovered: true },
			{ isSelected: true },
			{ isDimmed: true },
		]) {
			expect(
				getEventCardLayers({ ...atRest, ...state, lane: 5 }).cardFilter,
			).toBe("none")
		}
	})
})
