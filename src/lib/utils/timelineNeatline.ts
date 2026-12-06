/**
 * Graduations of the neatline, the atlas-plate frame around the timeline: along its top
 * and bottom edges, a band alternately inked and left blank between consecutive major
 * ticks, like the scale border of a map. Only the timeline's own years are graduated.
 */

/** One inked stretch of the band, in viewport px */
export type NeatlineSegment = { x: number; width: number }

/**
 * Inked segments of the band across the viewport: every other major interval, by the
 * interval's index from year 0, so a segment keeps its colour while panning.
 */
export function getNeatlineSegments({
	leftEdgeYear,
	yearsPerPixel,
	majorTickInterval,
	viewportWidth,
	startYear,
	endYear,
}: {
	leftEdgeYear: number
	yearsPerPixel: number
	majorTickInterval: number
	viewportWidth: number
	/** The timeline's bounds: nothing is graduated outside them */
	startYear: number
	endYear: number
}): NeatlineSegment[] {
	if (yearsPerPixel <= 0 || majorTickInterval <= 0 || viewportWidth <= 0) {
		return []
	}
	const rightEdgeYear = leftEdgeYear + viewportWidth * yearsPerPixel
	const toX = (year: number): number => (year - leftEdgeYear) / yearsPerPixel

	const segments: NeatlineSegment[] = []
	const first = Math.floor(
		Math.max(leftEdgeYear, startYear) / majorTickInterval,
	)
	for (let index = first; index * majorTickInterval < rightEdgeYear; index++) {
		if (Math.abs(index % 2) !== 1) continue
		const from = Math.max(index * majorTickInterval, startYear, leftEdgeYear)
		const to = Math.min((index + 1) * majorTickInterval, endYear, rightEdgeYear)
		if (to <= from) continue
		const x = toX(from)
		segments.push({ x, width: toX(to) - x })
	}
	return segments
}
