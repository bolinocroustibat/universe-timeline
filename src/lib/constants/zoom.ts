import { TIMELINE_EDGE_PADDING_RATIO } from "./layout"
import { TIME_CONSTANTS } from "./timeline"

// Default zoom level
export const DEFAULT_ZOOM_LEVEL = 1

/** Minimum pixel spacing between minor tick labels before they are shown. */
export const MIN_MINOR_LABEL_SPACING_PX = 85

export type ZoomScale = {
	level: number
	tierId: string
	viewportYearSpan: number
	majorTickInterval: number
	minorTickInterval: number
}

type TickTier = {
	id: string
	majorTickInterval: number
	minorTickInterval: number
	viewportYearSpans: number[]
}

// 29 zoom levels. Level 1 span is derived from TIME_CONSTANTS in buildZoomScales().
// Each tier starts where the screen spans 10 of its major ticks (as the next tiers do),
// so its name matches the labels read on the axis.
const TICK_TIERS: TickTier[] = [
	{
		id: "universe",
		majorTickInterval: 1_000_000_000,
		minorTickInterval: 100_000_000,
		viewportYearSpans: [
			13_800_000_000, 8_306_623_863, 5_000_000_000, 2_236_067_977,
		],
	},
	{
		id: "hundred-million",
		majorTickInterval: 100_000_000,
		minorTickInterval: 10_000_000,
		viewportYearSpans: [1_000_000_000, 547_722_558, 300_000_000, 173_205_081],
	},
	{
		id: "ten-million",
		majorTickInterval: 10_000_000,
		minorTickInterval: 1_000_000,
		viewportYearSpans: [100_000_000, 54_772_256, 30_000_000, 17_320_508],
	},
	{
		id: "million",
		majorTickInterval: 1_000_000,
		minorTickInterval: 100_000,
		viewportYearSpans: [10_000_000, 5_477_226, 3_000_000, 1_732_051],
	},
	{
		id: "hundred-thousand",
		majorTickInterval: 100_000,
		minorTickInterval: 10_000,
		viewportYearSpans: [1_000_000, 547_723, 300_000, 173_205],
	},
	{
		id: "ten-thousand",
		majorTickInterval: 10_000,
		minorTickInterval: 1_000,
		viewportYearSpans: [100_000, 54_772, 30_000, 17_321],
	},
	{
		id: "thousand",
		majorTickInterval: 1_000,
		minorTickInterval: 100,
		viewportYearSpans: [10_000, 5_477, 3_000, 1_732],
	},
	{
		id: "century",
		majorTickInterval: 100,
		minorTickInterval: 10,
		viewportYearSpans: [1_000],
	},
]

function buildZoomScales(): ZoomScale[] {
	let level = 1
	const fullTimelineSpan = TIME_CONSTANTS.END_YEAR - TIME_CONSTANTS.START_YEAR

	const scales = TICK_TIERS.flatMap((tier) =>
		tier.viewportYearSpans.map((viewportYearSpan) => ({
			level: level++,
			tierId: tier.id,
			viewportYearSpan,
			majorTickInterval: tier.majorTickInterval,
			minorTickInterval: tier.minorTickInterval,
		})),
	)

	// Level 1 shows the whole timeline plus its edge margins on both sides
	if (scales.length > 0) {
		scales[0].viewportYearSpan =
			fullTimelineSpan / (1 - 2 * TIMELINE_EDGE_PADDING_RATIO)
	}

	return scales
}

export const ZOOM_SCALES = buildZoomScales()
export const MAX_ZOOM_LEVEL = ZOOM_SCALES.length

/**
 * The scale of a zoom level, falling back to the default level's scale for a level
 * that doesn't exist (the app starts at DEFAULT_ZOOM_LEVEL, so that is the safe one).
 */
export function getZoomScale(level: number): ZoomScale {
	const scale =
		ZOOM_SCALES.find((candidate) => candidate.level === level) ??
		ZOOM_SCALES.find((candidate) => candidate.level === DEFAULT_ZOOM_LEVEL)
	if (!scale) throw new Error(`No scale for zoom level ${DEFAULT_ZOOM_LEVEL}`)
	return scale
}

/**
 * Wheel/trackpad zoom pacing (see `src/lib/utils/wheelZoom.ts`).
 * The first wheel event of a gesture zooms one level right away (a mouse notch);
 * the rest of the gesture (trackpad swipe and its momentum) must add up this many
 * pixels per extra level, and levels are at least `WHEEL_ZOOM_COOLDOWN_MS` apart.
 */
export const WHEEL_ZOOM_STEP_PX = 90

/** Same as `WHEEL_ZOOM_STEP_PX` for a trackpad pinch, whose deltas are much smaller. */
export const PINCH_ZOOM_STEP_PX = 25

/**
 * Two-finger pinch on a touch screen (see `src/lib/utils/touchPinch.ts`): the spread
 * between the fingers grows or shrinks by this factor per zoom level. A level spans
 * about 1.8 times the next one, so the timeline follows the fingers a little faster
 * than they move, which reads as more responsive.
 */
export const TOUCH_PINCH_STEP_RATIO = 1.4

/** Minimum time between two zoom levels within one gesture (ms). */
export const WHEEL_ZOOM_COOLDOWN_MS = 100

/**
 * Minimum time between two zoom levels while a zoom key is held (ms): the key's
 * auto-repeat is faster than a level's glide (see `src/lib/utils/keyboardZoom.ts`).
 */
export const KEYBOARD_ZOOM_REPEAT_MS = 150

/** A pause this long between wheel events starts a new gesture (ms). */
export const WHEEL_GESTURE_IDLE_MS = 250
