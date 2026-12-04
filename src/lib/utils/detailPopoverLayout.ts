import { estimateDetailContentHeight } from "#lib/utils/detailContentFit.js"

export type DetailPopoverPlacement = "above" | "below"

export type DetailPopoverLayout = {
	popoverLeft: number
	popoverTop: number
	placement: DetailPopoverPlacement
	arrowOffsetX: number
	popoverWidth: number
	/** Room between the anchor and the zone edge on the chosen side (px), when the zone bottom is known. */
	availableHeight?: number
}

export const DETAIL_POPOVER_MAX_WIDTH = 280
export const DETAIL_POPOVER_SCREEN_PADDING = 16
export const DETAIL_POPOVER_GAP = 8
/** Notices sit above cards and the pan arrows (z-index 1001). */
export const DETAIL_POPOVER_Z_INDEX = 1100
/**
 * Max height of a popover description before it scrolls. Used as-is: estimating it
 * from the text undercounted the visible space and cut short descriptions.
 */
export const DETAIL_POPOVER_MAX_SCROLL_HEIGHT = 192

export function clampPopoverCenterX(
	centerX: number,
	popoverWidth: number,
	viewportWidth: number,
): number {
	const halfWidth = popoverWidth / 2
	const minCenter = DETAIL_POPOVER_SCREEN_PADDING + halfWidth
	const maxCenter = viewportWidth - DETAIL_POPOVER_SCREEN_PADDING - halfWidth

	if (maxCenter <= minCenter) {
		return viewportWidth / 2
	}

	return Math.min(Math.max(centerX, minCenter), maxCenter)
}

export function getDetailPopoverWidth(viewportWidth: number): number {
	return Math.min(
		DETAIL_POPOVER_MAX_WIDTH,
		Math.max(0, viewportWidth - DETAIL_POPOVER_SCREEN_PADDING * 2),
	)
}

type TopAnchoredPopoverParams = {
	anchorX: number
	anchorTop: number
	anchorBottom: number
	zoneTop: number
	/**
	 * Bottom of the zone the popover must stay in. When given and the popover fits on
	 * neither side, it goes on the side with more room instead of always below.
	 */
	zoneBottom?: number
	popoverWidth: number
	viewportWidth: number
	estimatedPopoverHeight: number
}

/** Popover layout using top-based coordinates (geological periods zone). */
export function getTopAnchoredDetailPopoverLayout(
	params: TopAnchoredPopoverParams,
): DetailPopoverLayout {
	const {
		anchorX,
		anchorTop,
		anchorBottom,
		zoneTop,
		zoneBottom,
		popoverWidth,
		viewportWidth,
		estimatedPopoverHeight,
	} = params

	const needed = estimatedPopoverHeight + DETAIL_POPOVER_GAP
	const spaceAbove = anchorTop - zoneTop
	const spaceBelow =
		zoneBottom === undefined
			? Number.POSITIVE_INFINITY
			: zoneBottom - anchorBottom
	const placement: DetailPopoverPlacement =
		spaceAbove >= needed || (spaceBelow < needed && spaceAbove > spaceBelow)
			? "above"
			: "below"

	const anchorY = placement === "above" ? anchorTop : anchorBottom
	const popoverLeft = clampPopoverCenterX(anchorX, popoverWidth, viewportWidth)
	const popoverTop =
		placement === "above"
			? anchorY - DETAIL_POPOVER_GAP
			: anchorY + DETAIL_POPOVER_GAP

	return {
		popoverLeft,
		popoverTop,
		placement,
		arrowOffsetX: anchorX - popoverLeft,
		popoverWidth,
		availableHeight:
			zoneBottom === undefined
				? undefined
				: Math.max(
						0,
						(placement === "above" ? spaceAbove : spaceBelow) -
							DETAIL_POPOVER_GAP,
					),
	}
}

type BottomAnchoredPopoverParams = {
	anchorX: number
	anchorTopFromBottom: number
	anchorBottomFromBottom: number
	zoneHeight: number
	popoverWidth: number
	viewportWidth: number
	estimatedPopoverHeight: number
}

/** Converts bottom-based anchor coords to top-based popover layout (events zone). */
export function getBottomAnchoredDetailPopoverLayout(
	params: BottomAnchoredPopoverParams,
): DetailPopoverLayout {
	const {
		anchorX,
		anchorTopFromBottom,
		anchorBottomFromBottom,
		zoneHeight,
		popoverWidth,
		viewportWidth,
		estimatedPopoverHeight,
	} = params

	return getTopAnchoredDetailPopoverLayout({
		anchorX,
		anchorTop: zoneHeight - anchorTopFromBottom,
		anchorBottom: zoneHeight - anchorBottomFromBottom,
		zoneTop: 0,
		zoneBottom: zoneHeight,
		popoverWidth,
		viewportWidth,
		estimatedPopoverHeight,
	})
}

export function estimateDetailPopoverHeight(
	title: string,
	subtitle: string | undefined,
	description: string,
	popoverWidth: number,
): number {
	return estimateDetailContentHeight(
		{ title, subtitle, description },
		popoverWidth,
	)
}
