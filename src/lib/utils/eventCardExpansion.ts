import {
	EVENT_CARD_EXPANDED_WIDTH,
	EVENT_CARD_HEIGHT,
	EVENT_HILL_HEIGHT_PX,
	EVENTS_ZONE_AXIS_PX,
} from "#lib/constants/index.js"
import { estimateLineCount } from "#lib/utils/detailContentFit.js"
import { clampCardToViewport } from "#lib/utils/eventLayout.js"

/**
 * Gap kept between an unfolded card and the viewport sides / zone top (px). On the
 * sides, it shrinks when the card's talon is closer to the edge (see clampCardToViewport).
 */
export const EXPANDED_CARD_MARGIN_PX = 8

/** Card footer: vertical padding, title line and date line heights (px). Matches EventCard. */
const FOOTER_PADDING_Y = 12
const FOOTER_TITLE_LINE_PX = 18
const FOOTER_DATE_LINE_PX = 20
const FOOTER_MAX_TITLE_LINES = 2
/** Description block: vertical padding and line height of its 12.5px text (px). Matches EventCard. */
const DESCRIPTION_PADDING_Y = 20
const DESCRIPTION_LINE_PX = 20.5

export type ExpandedEventCardGeometry = {
	x: number
	width: number
	/** Total height of the unfolded card */
	height: number
	/**
	 * Distance from the events zone floor to the unfolded card's bottom edge (px): the
	 * folded card's when it opens upwards, lower when it opens downwards. The talon ends
	 * there.
	 */
	bottom: number
	/**
	 * Where the description opens: above the title (the card keeps its bottom edge), or,
	 * when there isn't room above, below it (the card keeps its top edge). Either way the
	 * title and date stay where they were on the folded card.
	 */
	direction: "up" | "down"
	/** Title + date block, at the bottom (opening up) or the top (opening down) */
	footerHeight: number
	/** The description doesn't fit the available height and scrolls inside the card */
	scrolls: boolean
}

type ExpandedEventCardParams = {
	cardX: number
	cardWidth: number
	/** The card spans the event's duration: keep its width and position when wide enough */
	isInterval: boolean
	/** X of the card's talon (its date): the card always keeps it inside */
	talonX: number
	/** Distance from the events zone floor to the folded card's bottom edge (px) */
	bottom: number
	/** The event has a hill: a card opening downwards stops above it, not just above the axis */
	hasHill: boolean
	/** Room above the events zone floor the card may grow into (px) */
	roomHeight: number
	viewportWidth: number
	title: string
	description: string
}

/**
 * Geometry of an event card unfolded in place to show its description.
 *
 * The title and date stay where they are on the folded card. The description opens
 * above them (the card keeps its bottom edge, on its talon) when it fits there or there
 * is more room above; otherwise below them (the card keeps its top edge, and its talon
 * shortens), down to a margin above its hill or the axis. It widens to at least
 * EVENT_CARD_EXPANDED_WIDTH, centred on the folded card and kept inside the viewport
 * with its talon inside it;
 * an interval already wider keeps its width and position, still spanning its duration.
 * The height is capped by the room on that side; past that, the description scrolls.
 */
export function getExpandedEventCardGeometry(
	params: ExpandedEventCardParams,
): ExpandedEventCardGeometry {
	const {
		cardX,
		cardWidth,
		isInterval,
		talonX,
		bottom,
		hasHill,
		roomHeight,
		viewportWidth,
		title,
		description,
	} = params

	const maxWidth = Math.max(
		cardWidth,
		viewportWidth - EXPANDED_CARD_MARGIN_PX * 2,
	)
	let x = cardX
	let width = cardWidth

	if (!(isInterval && cardWidth >= EVENT_CARD_EXPANDED_WIDTH)) {
		width = Math.min(Math.max(cardWidth, EVENT_CARD_EXPANDED_WIDTH), maxWidth)
		x = clampCardToViewport({
			centeredX: cardX + cardWidth / 2 - width / 2,
			width,
			talonX,
			viewportWidth,
			margin: EXPANDED_CARD_MARGIN_PX,
		})
	}

	const titleLines = Math.max(
		1,
		Math.min(FOOTER_MAX_TITLE_LINES, estimateLineCount(title, width)),
	)
	const footerHeight =
		FOOTER_PADDING_Y + titleLines * FOOTER_TITLE_LINE_PX + FOOTER_DATE_LINE_PX

	const descriptionHeight = description
		? DESCRIPTION_PADDING_Y +
			estimateLineCount(description, width) * DESCRIPTION_LINE_PX
		: 0
	const fullHeight = footerHeight + descriptionHeight

	// Room to grow upwards (up to the top of the zones) and downwards (from the folded
	// card's top edge down to a margin above the hill, or the axis)
	const roomAbove = roomHeight - bottom - EXPANDED_CARD_MARGIN_PX
	const top = bottom + EVENT_CARD_HEIGHT
	const floor =
		EVENTS_ZONE_AXIS_PX +
		(hasHill ? EVENT_HILL_HEIGHT_PX : 0) +
		EXPANDED_CARD_MARGIN_PX
	const roomBelow = top - floor
	const direction =
		fullHeight > roomAbove && roomBelow > roomAbove ? "down" : "up"

	const available = Math.max(
		footerHeight,
		direction === "up" ? roomAbove : roomBelow,
	)
	const height = Math.min(fullHeight, available)

	return {
		x,
		width,
		height,
		bottom: direction === "up" ? bottom : top - height,
		direction,
		footerHeight,
		scrolls: fullHeight > available,
	}
}
