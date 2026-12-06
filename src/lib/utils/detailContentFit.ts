/** Typography heuristics to estimate how text wraps in cards and bands (matches their padding). */
export const DETAIL_CHAR_WIDTH = 7.5
export const DETAIL_HORIZONTAL_PADDING = 32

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
