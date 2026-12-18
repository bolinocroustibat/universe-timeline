import { GEOLOGICAL_PERIOD_CHILD_HEIGHT_RATIO } from "#lib/constants/index.js"
import type { GeologicalPeriod } from "#lib/types/index.js"
import { estimateLineCount } from "#lib/utils/detailContentFit.js"

/**
 * What the periods' layout needs from the data, built once when it loads (not on every
 * frame while panning): lookups by id, each period's depth, and each band (depth) sorted
 * by start.
 */
export type GeologicalPeriodIndex = {
	byId: Map<number, GeologicalPeriod>
	depthById: Map<number, number>
	bandsByDepth: Map<number, GeologicalPeriod[]>
}

export type GeologicalPeriodWithLayout = GeologicalPeriod & {
	depth: number
	leftGeologicalPeriod: GeologicalPeriod | null
	rightGeologicalPeriod: GeologicalPeriod | null
	hasVisibleDescendants: boolean
}

export type GeologicalPeriodCardGeometry = {
	height: number
	bottom: number
	zIndex: number
}

const Z_INDEX_SELECTED = 1000
const Z_INDEX_BASE = 100

/**
 * Below this on-screen width (px), a boundary's uncertainty is drawn as the plain line
 * between two bands, as for an exact date.
 */
export const GEOLOGICAL_PERIOD_FADE_MIN_WIDTH_PX = 3

/**
 * The fade drawn across the boundary where a period starts: over its start uncertainty,
 * the colour of the period before it blends into its own. In the data, a boundary's
 * uncertainty is carried by the later period's start, so each boundary is drawn once.
 *
 * @returns the fade's width in px, centred on the period's left edge, or null when the
 * boundary is off-screen, has no neighbour on its left, or is too narrow to show
 */
export function getGeologicalPeriodStartFadeWidth({
	start,
	startUncertainty,
	leftEdgeYear,
	yearsPerPixel,
	hasLeftNeighbour,
}: {
	start: number
	startUncertainty: number
	leftEdgeYear: number
	yearsPerPixel: number
	hasLeftNeighbour: boolean
}): number | null {
	if (!hasLeftNeighbour || yearsPerPixel <= 0 || start < leftEdgeYear) {
		return null
	}
	const width = startUncertainty / yearsPerPixel
	return width >= GEOLOGICAL_PERIOD_FADE_MIN_WIDTH_PX ? width : null
}

/**
 * Smallest band that shows its name (px): one line of the title (15px for an eon, 13px
 * below, at a 1.25 line height) with a little air, and room for a few letters before the
 * ellipsis (in spaced capitals, at least three). Narrower or lower bands stay unnamed; their name is in the tooltip and in the
 * unfolded band.
 */
export const GEOLOGICAL_PERIOD_TITLE_MIN_HEIGHT_PX = 22
export const GEOLOGICAL_PERIOD_TITLE_MIN_WIDTH_PX = 60

/** Whether a band of this size shows its name. */
export function geologicalPeriodTitleFits(
	width: number,
	height: number,
): boolean {
	return (
		width >= GEOLOGICAL_PERIOD_TITLE_MIN_WIDTH_PX &&
		height >= GEOLOGICAL_PERIOD_TITLE_MIN_HEIGHT_PX
	)
}

/** Minimum width of an unfolded period, so its description reads (px). */
export const GEOLOGICAL_PERIOD_UNFOLDED_MIN_WIDTH_PX = 320
/** Gap kept between an unfolded period and the viewport sides / its room's bottom (px). */
export const GEOLOGICAL_PERIOD_UNFOLDED_MARGIN_PX = 8

/** Unfolded period text: padding, title, dates and description lines (px). Matches GeologicalPeriodUnfolded. */
const UNFOLDED_PADDING_Y = 32
const UNFOLDED_TITLE_LINE_PX = 24
const UNFOLDED_DATES_LINE_PX = 22
const UNFOLDED_DESCRIPTION_GAP_PX = 8
const UNFOLDED_DESCRIPTION_LINE_PX = 20.5
/** Sources footnote: top margin, rule and padding, and line height (px). Matches SourcesNote. */
const UNFOLDED_SOURCES_SPACING_Y = 17
const UNFOLDED_SOURCES_LINE_PX = 13.5
/** Added to the estimated text height, which can fall a few px short; too much is harmless */
const UNFOLDED_TEXT_SLACK_PX = 4

export type GeologicalPeriodUnfoldedGeometry = {
	x: number
	/** From the top of the content area (px) */
	top: number
	width: number
	height: number
	/** Never shorter than the band itself (px) */
	minHeight: number
	/** The description doesn't fit the room and scrolls inside the band */
	scrolls: boolean
}

/**
 * Geometry of a selected period unfolded in place: the band itself, at its own place and
 * top edge, with its own sides (pulled a margin in where the screen edge cuts it, so its
 * text is never cut), widened around its centre to at least
 * GEOLOGICAL_PERIOD_UNFOLDED_MIN_WIDTH_PX when narrower, growing down over the
 * bands and events below until its title, dates, description and sources fit. Past
 * `roomBottom`, the description scrolls. The height is estimated generously from the
 * text's length; rendered, the band shrinks to its content (GeologicalPeriodUnfolded).
 */
export function getGeologicalPeriodUnfoldedGeometry({
	bandX,
	bandWidth,
	bandTop,
	bandHeight,
	viewportWidth,
	roomBottom,
	title,
	description,
	sources = "",
}: {
	/** Visible part of the band (clamped to the viewport) */
	bandX: number
	bandWidth: number
	/** From the top of the content area (px) */
	bandTop: number
	bandHeight: number
	viewportWidth: number
	/** Lowest point the unfolded band may reach, from the top of the content area (px) */
	roomBottom: number
	title: string
	description: string
	/** The sources footnote as it reads (formatSourcesLine); empty when none */
	sources?: string
}): GeologicalPeriodUnfoldedGeometry {
	const margin = GEOLOGICAL_PERIOD_UNFOLDED_MARGIN_PX
	// The band's own edges, pulled in only where the screen edge cuts it
	let left = Math.max(bandX, margin)
	let right = Math.min(bandX + bandWidth, viewportWidth - margin)
	const minWidth = Math.min(
		GEOLOGICAL_PERIOD_UNFOLDED_MIN_WIDTH_PX,
		viewportWidth - margin * 2,
	)
	if (right - left < minWidth) {
		// Too narrow to read: widen around its centre, kept on screen
		const centre = (left + right) / 2
		left = Math.max(
			margin,
			Math.min(viewportWidth - margin - minWidth, centre - minWidth / 2),
		)
		right = left + minWidth
	}
	const x = left
	const width = right - left

	const titleLines = Math.min(2, Math.max(1, estimateLineCount(title, width)))
	const descriptionHeight = description
		? UNFOLDED_DESCRIPTION_GAP_PX +
			UNFOLDED_TEXT_SLACK_PX +
			estimateLineCount(description, width) * UNFOLDED_DESCRIPTION_LINE_PX
		: 0
	const sourcesHeight =
		description && sources
			? UNFOLDED_SOURCES_SPACING_Y +
				estimateLineCount(sources, width) * UNFOLDED_SOURCES_LINE_PX
			: 0
	const contentHeight =
		UNFOLDED_PADDING_Y +
		titleLines * UNFOLDED_TITLE_LINE_PX +
		UNFOLDED_DATES_LINE_PX +
		descriptionHeight +
		sourcesHeight
	const fullHeight = Math.max(bandHeight, contentHeight)
	const available = Math.max(bandHeight, roomBottom - margin - bandTop)

	return {
		x,
		top: bandTop,
		width,
		height: Math.min(fullHeight, available),
		minHeight: bandHeight,
		scrolls: fullHeight > available,
	}
}

export function getGeologicalPeriodDepth(
	geologicalPeriod: GeologicalPeriod,
	byId: Map<number, GeologicalPeriod>,
): number {
	let depth = 0
	let current: GeologicalPeriod | undefined = geologicalPeriod
	const visited = new Set<number>()

	while (current.parentPeriodId != null) {
		if (visited.has(current.id)) break
		visited.add(current.id)

		const parent = byId.get(current.parentPeriodId)
		if (!parent) break

		depth++
		current = parent
	}

	return depth
}

export function buildGeologicalPeriodIndex(
	geologicalPeriods: GeologicalPeriod[],
): GeologicalPeriodIndex {
	const byId = new Map(
		geologicalPeriods.map((geologicalPeriod) => [
			geologicalPeriod.id,
			geologicalPeriod,
		]),
	)
	const depthById = new Map<number, number>()

	const bandsByDepth = new Map<number, GeologicalPeriod[]>()
	for (const geologicalPeriod of geologicalPeriods) {
		const depth = getGeologicalPeriodDepth(geologicalPeriod, byId)
		depthById.set(geologicalPeriod.id, depth)
		const band = bandsByDepth.get(depth) ?? []
		band.push(geologicalPeriod)
		bandsByDepth.set(depth, band)
	}
	for (const band of bandsByDepth.values()) {
		band.sort((a, b) => a.start - b.start)
	}

	return { byId, depthById, bandsByDepth }
}

export function isGeologicalPeriodVisible(
	geologicalPeriod: GeologicalPeriod,
	leftEdgeYear: number,
	rightEdgeYear: number,
): boolean {
	return (
		geologicalPeriod.end >= leftEdgeYear &&
		geologicalPeriod.start <= rightEdgeYear
	)
}

export function getNormalGeologicalPeriodGeometry(
	depth: number,
	zoneHeight: number,
): Pick<GeologicalPeriodCardGeometry, "height" | "bottom"> {
	if (zoneHeight <= 0) {
		return { height: 0, bottom: 0 }
	}

	if (depth === 0) {
		return { height: zoneHeight, bottom: 0 }
	}

	const height = zoneHeight * GEOLOGICAL_PERIOD_CHILD_HEIGHT_RATIO ** depth
	return { height, bottom: zoneHeight - height }
}

export function getGeologicalPeriodCardGeometry({
	depth,
	zoneHeight,
	isSelected,
	hasVisibleDescendants: hasDescendants,
}: {
	depth: number
	zoneHeight: number
	isSelected: boolean
	hasVisibleDescendants: boolean
}): GeologicalPeriodCardGeometry {
	const { height: nominalHeight, bottom } = getNormalGeologicalPeriodGeometry(
		depth,
		zoneHeight,
	)
	const height =
		hasDescendants && zoneHeight > 0
			? nominalHeight * GEOLOGICAL_PERIOD_CHILD_HEIGHT_RATIO
			: nominalHeight

	return {
		height,
		bottom,
		zIndex: isSelected ? Z_INDEX_SELECTED : Z_INDEX_BASE + depth,
	}
}

/**
 * The periods on screen, with their depth, their visible neighbours in their band and
 * whether any of their descendants is visible. Uses the index built once from the data,
 * so a frame only filters and walks the visible periods.
 */
export function buildVisibleGeologicalPeriodLayouts(
	index: GeologicalPeriodIndex,
	leftEdgeYear: number,
	rightEdgeYear: number,
): GeologicalPeriodWithLayout[] {
	const visibleBands = [...index.bandsByDepth].map(
		([depth, band]) =>
			[
				depth,
				band.filter((geologicalPeriod) =>
					isGeologicalPeriodVisible(
						geologicalPeriod,
						leftEdgeYear,
						rightEdgeYear,
					),
				),
			] as const,
	)

	// Every ancestor of a visible period has a visible descendant
	const withVisibleDescendants = new Set<number>()
	for (const [, band] of visibleBands) {
		for (const geologicalPeriod of band) {
			let parentId = geologicalPeriod.parentPeriodId
			while (parentId != null && !withVisibleDescendants.has(parentId)) {
				withVisibleDescendants.add(parentId)
				parentId = index.byId.get(parentId)?.parentPeriodId ?? null
			}
		}
	}

	return visibleBands.flatMap(([depth, band]) =>
		band.map((geologicalPeriod, i) => ({
			...geologicalPeriod,
			depth,
			leftGeologicalPeriod: band[i - 1] ?? null,
			rightGeologicalPeriod: band[i + 1] ?? null,
			hasVisibleDescendants: withVisibleDescendants.has(geologicalPeriod.id),
		})),
	)
}
