import {
	EVENT_Z_INDEX_BASE,
	EVENT_Z_INDEX_HOVERED,
	EVENT_Z_INDEX_SELECTED,
} from "#lib/constants/index.js"
import { DETAIL_POPOVER_Z_INDEX } from "#lib/utils/detailPopoverLayout.js"

/**
 * How an event card and its talon are layered: their z-indexes and the card's aerial
 * perspective.
 */

/** Darkening of the paper of a card infinitely far back in its pile */
export const AERIAL_MAX_DARKENING = 0.15

export type EventCardLayerState = {
	isSelected: boolean
	isHovered: boolean
	/** Another event is selected: this one fades back */
	isDimmed: boolean
	/** The event has a description, so selecting it unfolds the card */
	hasDescription: boolean
	lane: number
}

export type EventCardLayers = {
	cardZIndex: number
	talonZIndex: number
	/** CSS filter of the card */
	cardFilter: string
}

export function getEventCardLayers({
	isSelected,
	isHovered,
	isDimmed,
	hasDescription,
	lane,
}: EventCardLayerState): EventCardLayers {
	// Cards overlap like a deck: all cards at rest share one z-index, the depth coming
	// from the painting order (Content renders them highest lane first). An unfolded
	// card is read like a notice: above the pan arrows (z-index 1001) too
	const cardZIndex =
		isSelected && hasDescription
			? DETAIL_POPOVER_Z_INDEX
			: isSelected
				? EVENT_Z_INDEX_SELECTED
				: isHovered
					? EVENT_Z_INDEX_HOVERED
					: EVENT_Z_INDEX_BASE
	// Talons, hills and talon hit areas stay behind every card at rest; a hovered or
	// selected one comes to the front with its card, so it can be followed to the axis
	const talonZIndex =
		isSelected || isHovered ? cardZIndex : EVENT_Z_INDEX_BASE - 100
	// Aerial perspective: cards further back in the pile get slightly darker paper,
	// easing towards AERIAL_MAX_DARKENING so a high pile darkens with no step at a lane
	const cardFilter =
		isSelected || isHovered || isDimmed
			? "none"
			: `brightness(${(1 - AERIAL_MAX_DARKENING * (1 - Math.exp(-lane / 6))).toFixed(3)})`
	return { cardZIndex, talonZIndex, cardFilter }
}
