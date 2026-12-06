/** Typography heuristics to estimate how text wraps in cards and bands (matches their padding). */
export const DETAIL_CHAR_WIDTH = 7.5
export const DETAIL_HORIZONTAL_PADDING = 32
export const DETAIL_VERTICAL_PADDING = 32
export const DETAIL_TITLE_LINE_HEIGHT = 22

/** Estimated number of wrapped lines for `text` in a container of this width. */
export function estimateLineCount(
	text: string,
	containerWidth: number,
): number {
	if (!text) {
		return 0
	}

	const innerWidth = Math.max(0, containerWidth - DETAIL_HORIZONTAL_PADDING)
	const charsPerLine = Math.max(1, Math.floor(innerWidth / DETAIL_CHAR_WIDTH))

	return Math.max(1, Math.ceil(text.length / charsPerLine))
}

/** Title-only fit check (band/card header without description). */
export function detailTitleFitsInContainer(
	title: string,
	containerWidth: number,
	containerHeight: number,
): boolean {
	if (containerWidth <= 0 || containerHeight <= 0) {
		return false
	}

	const titleLines = Math.min(1, estimateLineCount(title, containerWidth))
	const height = DETAIL_VERTICAL_PADDING + titleLines * DETAIL_TITLE_LINE_HEIGHT

	return height <= containerHeight
}
