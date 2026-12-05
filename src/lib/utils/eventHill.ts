/**
 * Shape of the "hill" drawn on the time axis under an event's date margin.
 *
 * - an uncertain bound is a rounded slope, from the axis up to the top
 * - a fixed bound is a vertical wall
 * - the part the event surely covers (its core) is a flat top
 *
 * A single date with a ± margin has no core: both slopes meet in a bell.
 * Coordinates are local to the hill's box: x from 0 (extent start) to `width`,
 * y from 0 (top) to `height` (the axis).
 */
export type EventHillShape = {
	width: number
	height: number
	/** Core start and end, from the extent start (px) */
	coreLeft: number
	coreRight: number
	startFixed: boolean
	endFixed: boolean
}

/** Bezier handles of a slope, as fractions of its width (a smooth, bell-like curve). */
const SLOPE_FOOT = 0.64
const SLOPE_SHOULDER = 0.4

function round(value: number): number {
	return Math.round(value * 100) / 100
}

export function buildEventHillPath(shape: EventHillShape): string {
	const { width, height, startFixed, endFixed } = shape
	const coreLeft = Math.max(0, Math.min(width, shape.coreLeft))
	const coreRight = Math.max(coreLeft, Math.min(width, shape.coreRight))

	let d = `M0 ${round(height)}`

	const leftSlope = coreLeft
	if (startFixed || leftSlope <= 0) {
		d += ` L0 0`
	} else {
		d += ` C${round(leftSlope * SLOPE_FOOT)} ${round(height)} ${round(coreLeft - leftSlope * SLOPE_SHOULDER)} 0 ${round(coreLeft)} 0`
	}

	d += ` L${round(coreRight)} 0`

	const rightSlope = width - coreRight
	if (endFixed || rightSlope <= 0) {
		d += ` L${round(width)} ${round(height)}`
	} else {
		d += ` C${round(coreRight + rightSlope * SLOPE_SHOULDER)} 0 ${round(width - rightSlope * SLOPE_FOOT)} ${round(height)} ${round(width)} ${round(height)}`
	}

	return `${d} Z`
}
