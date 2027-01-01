import {
	EVENT_CARD_BORDER_PX,
	EVENT_CARD_EXPANDED_WIDTH,
	EVENT_CARD_HEIGHT,
	EVENT_CARD_HOVER_LIFT_PX,
	EVENT_HILL_HEIGHT_PX,
	EVENT_LANE_PEEK_GAP_PX,
	STAGE_AXIS_PX,
} from "#lib/constants/index.js"
import type { CardImage, SupportedLocales } from "#lib/types/index.js"
import { formatImageCreditLine, getCardImageBox } from "#lib/utils/cardImage.js"
import { stripDescriptionLinks } from "#lib/utils/descriptionLinks.js"
import { estimateLineCount } from "#lib/utils/detailContentFit.js"
import { makeRoomForUnfoldedCard } from "#lib/utils/eventLanes.js"
import {
	clampCardToViewport,
	type EventLayout,
} from "#lib/utils/eventLayout.js"
import { formatSourcesLine } from "#lib/utils/sourcesFormat.js"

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
/**
 * Sources footnote under the description: its top margin, rule and padding, and its
 * line height (px). Matches EventCard. Its lines are counted at the description's
 * character width, which overestimates them: the card then shrinks to its content.
 */
const SOURCES_SPACING_Y = 17
const SOURCES_LINE_PX = 13.5
/**
 * Added to the estimated text height, which can fall a few px short of the real one;
 * too much is harmless, as the rendered card shrinks to its content (EventCard)
 */
const TEXT_ESTIMATE_SLACK_PX = 4

export type ExpandedEventCardGeometry = {
	x: number
	width: number
	/** Total height of the unfolded card */
	height: number
	/**
	 * Distance from the stage floor to the unfolded card's bottom edge (px): the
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
	/** Distance from the stage floor to the folded card's bottom edge (px) */
	bottom: number
	/** The event has a hill: a card opening downwards stops above it, not just above the axis */
	hasHill: boolean
	/** Room above the stage floor the card may grow into (px) */
	roomHeight: number
	viewportWidth: number
	title: string
	description: string
	/** The sources footnote as it reads ("Sources: Wikipedia (…) · …"); empty when none */
	sources?: string
	/** The image at the top of the description, if any */
	image?: CardImage
	/** Its credit, on its own line of the sources footnote (formatImageCreditLine) */
	imageCredit?: string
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
 * The height, estimated generously from the text's length, is capped by the room on that
 * side; past that, the description scrolls. Rendered, the card shrinks to its content.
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
		sources = "",
		image,
		imageCredit = "",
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
			TEXT_ESTIMATE_SLACK_PX +
			estimateLineCount(description, width) * DESCRIPTION_LINE_PX
		: 0
	const sourcesLines =
		(sources ? estimateLineCount(sources, width) : 0) +
		(image && imageCredit ? estimateLineCount(imageCredit, width) : 0)
	const sourcesHeight =
		description && sourcesLines > 0
			? SOURCES_SPACING_Y + sourcesLines * SOURCES_LINE_PX
			: 0
	const imageHeight =
		description && image
			? getCardImageBox(image, width - 2 * EVENT_CARD_BORDER_PX).blockHeight
			: 0
	const fullHeight =
		footerHeight + imageHeight + descriptionHeight + sourcesHeight

	// Room to grow upwards (up to the top of the stage) and downwards (from the folded
	// card's top edge down to a margin above the hill, or the axis)
	const roomAbove = roomHeight - bottom - EXPANDED_CARD_MARGIN_PX
	const top = bottom + EVENT_CARD_HEIGHT
	const floor =
		STAGE_AXIS_PX +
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

/**
 * How far above an unfolded card the cards it pushes go (from its top edge to their
 * bottom edge, px). Preferred: the gap seen under it, down to the next card of its pile
 * or, at the bottom of the pile, to the hill band, so it sits in the middle. At least a
 * peek gap. Both count the lift of the unfolded card, which rises like a hovered one
 * while the cards around it stay down.
 */
function getUnfoldedCardClearance(
	layouts: EventLayout[],
	unfolded: EventLayout,
): { preferred: number; min: number } {
	const left = unfolded.card.x
	const right = left + unfolded.card.width
	// The hill band's top, or the top of the highest card below it in its pile
	let floor = STAGE_AXIS_PX + EVENT_HILL_HEIGHT_PX
	for (const other of layouts) {
		if (
			other !== unfolded &&
			other.bottom < unfolded.bottom &&
			other.card.x < right &&
			other.card.x + other.card.width > left
		) {
			floor = Math.max(floor, other.bottom + EVENT_CARD_HEIGHT)
		}
	}
	const pileGap = unfolded.bottom - floor
	const min = EVENT_CARD_HOVER_LIFT_PX + EVENT_LANE_PEEK_GAP_PX
	// Seen under the lifted card: the pile's gap plus the lift; the same above it
	const preferred =
		2 * EVENT_CARD_HOVER_LIFT_PX + Math.max(EVENT_LANE_PEEK_GAP_PX, pileGap)
	return { preferred: Math.max(min, preferred), min }
}

type UnfoldEventCardParams = {
	/** The selected event, if any */
	eventId: number | null
	locale: SupportedLocales
	/** Room above the stage floor the unfolded card may grow into (px) */
	roomHeight: number
	viewportWidth: number
	/** Pile ceilings, as given to buildEventLayouts */
	openCeiling: number
	ceilingUnderPeriods: number
	periodsStartX: number
}

/**
 * Unfolds the selected event's card (when it has a description) and makes room for it:
 * when it opens upwards without filling the stage, the cards it would cover rise above
 * it (see makeRoomForUnfoldedCard). Returns the layouts with the pushed cards' new
 * bottoms and talon heights, and the unfolded card's geometry (null when none unfolds).
 */
export function unfoldEventCard(
	layouts: EventLayout[],
	params: UnfoldEventCardParams,
): { layouts: EventLayout[]; expanded: ExpandedEventCardGeometry | null } {
	const { eventId, locale, roomHeight, viewportWidth } = params
	const index = layouts.findIndex((layout) => layout.event.id === eventId)
	const layout = layouts[index]
	const description =
		layout && stripDescriptionLinks(layout.event.description[locale])
	if (!layout || !description || roomHeight <= 0) {
		return { layouts, expanded: null }
	}

	const expanded = getExpandedEventCardGeometry({
		cardX: layout.card.x,
		cardWidth: layout.card.width,
		isInterval: layout.shape === "interval",
		talonX: layout.dateMarkerX,
		bottom: layout.bottom,
		hasHill: layout.hill !== null,
		roomHeight,
		viewportWidth,
		title: layout.event.name[locale],
		description,
		sources: formatSourcesLine(layout.event.sources ?? [], locale),
		image: layout.event.image,
		imageCredit: layout.event.image
			? formatImageCreditLine(layout.event.image, locale)
			: "",
	})
	// Opening downwards or scrolling, the card already has all the room there is
	if (expanded.direction === "down" || expanded.scrolls) {
		return { layouts, expanded }
	}

	const bottoms = makeRoomForUnfoldedCard(
		layouts.map((other) => ({
			collisionLeft: other.collisionLeft,
			collisionRight: other.collisionRight,
			cardLeft: other.card.x,
			cardRight: other.card.x + other.card.width,
			bottom: other.bottom,
		})),
		index,
		{
			left: expanded.x,
			right: expanded.x + expanded.width,
			bottom: expanded.bottom,
			top: expanded.bottom + expanded.height,
		},
		getUnfoldedCardClearance(layouts, layout),
		{
			openCeiling: params.openCeiling,
			ceilingUnderPeriods: params.ceilingUnderPeriods,
			periodsStartX: params.periodsStartX,
			cardHeight: EVENT_CARD_HEIGHT,
			peekGap: EVENT_LANE_PEEK_GAP_PX,
		},
	)

	return {
		layouts: layouts.map((other, otherIndex) => {
			const bottom = bottoms[otherIndex] ?? other.bottom
			return bottom === other.bottom
				? other
				: { ...other, bottom, markerHeight: bottom - STAGE_AXIS_PX }
		}),
		expanded,
	}
}
