import type { EventInk } from "#lib/types/index.js"

/** Each child geological period occupies this fraction of its parent's height (0–1). */
export const GEOLOGICAL_PERIOD_CHILD_HEIGHT_RATIO = 0.5

/** Share of the content area height used by the geological periods zone (0–1). The events zone fills the remainder. */
export const GEOLOGICAL_PERIODS_ZONE_HEIGHT_RATIO = 0.4

/** Distance from the bottom of the content area to the time axis line (px). Tick labels sit below it. */
export const TIMELINE_AXIS_BOTTOM_PX = 30

/** Length of minor tick marks hanging below the time axis (px). */
export const TIMELINE_MINOR_TICK_HEIGHT_PX = 4

/** Length of major tick marks hanging below the time axis (px). */
export const TIMELINE_MAJOR_TICK_HEIGHT_PX = 8

/** Gap between event marker tips and the top of the label band (px). */
export const EVENT_MARKER_LABEL_BAND_GAP_PX = 8

/**
 * Height of the time axis above the events zone floor (px): event markers sit on it,
 * labels and interval bands start from it. The zones end this far below the axis so
 * markers centred on the axis are not clipped.
 */
export const EVENT_CARD_MIN_BOTTOM_OFFSET_PX = 14

/** Total height of the timeline navigator strip below the content area (px). */
export const TIMELINE_NAVIGATOR_HEIGHT_PX = 80

/** Share of navigator height used by the draggable thumb (0–1). */
export const TIMELINE_NAVIGATOR_THUMB_HEIGHT_RATIO = 2 / 3

/**
 * Minimum width of the navigator's visible-window frame (px): zoomed in, the real
 * window is a fraction of a pixel wide, and the frame must stay visible and grabbable.
 */
export const TIMELINE_NAVIGATOR_THUMB_MIN_WIDTH_PX = 12

/** Major tick interval on the navigator track — billions of years. */
export const TIMELINE_NAVIGATOR_MAJOR_TICK_INTERVAL = 1_000_000_000

/** Minor tick interval on the navigator track — hundred-million years. */
export const TIMELINE_NAVIGATOR_MINOR_TICK_INTERVAL = 100_000_000

/** Display size of milestone icons on the navigator track (px). */
export const NAVIGATOR_MILESTONE_ICON_SIZE_PX = 34

/**
 * Event inks, in the order of `--ink-0` … `--ink-7` in app.css. An event names its ink
 * in events.jsonc (`ink`); events without one cycle through them in chronological order.
 */
export const EVENT_INKS: readonly EventInk[] = [
	"vermilion",
	"indigo",
	"ochre",
	"verdigris",
	"violet",
	"madder",
	"bistre",
	"graphite",
]

export const EVENT_INK_COUNT = EVENT_INKS.length

/** How far a hovered (or selected) event card lifts; its talon stretches by the same amount. */
export const EVENT_CARD_HOVER_LIFT_PX = 6

/** Minimum width of an event card unfolded to show its description (px). */
export const EVENT_CARD_EXPANDED_WIDTH = 300

/** Height of the hill drawn on the axis under an event's date margin (px). */
export const EVENT_HILL_HEIGHT_PX = 36

/** Below this on-screen width, a margin gets no hill: the event is drawn as a point (px). */
export const EVENT_HILL_MIN_WIDTH_PX = 8

/**
 * Margin left on screen before the start of the timeline and after the present day, as
 * a share of the visible span (0.5% ≈ 7px on a 1440px screen, at every zoom level), so
 * the talons of the Big Bang and of the latest events are never cut by the screen edge.
 */
export const TIMELINE_EDGE_PADDING_RATIO = 0.005
