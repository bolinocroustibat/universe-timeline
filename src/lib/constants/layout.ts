import type { EventImportance, EventInk } from "#lib/types/index.js"

/** Each child geological period occupies this fraction of its parent's height (0–1). */
export const GEOLOGICAL_PERIOD_CHILD_HEIGHT_RATIO = 0.5

/**
 * The stage is the area where event cards and geological periods are drawn, from just
 * under the time axis up to STAGE_GAP_PX below the top of the content area. Events may
 * use its whole height, except under the geological periods band hanging at its top.
 */

/** Share of the stage height taken by the geological periods band (0–1). */
export const PERIODS_BAND_HEIGHT_RATIO = 0.4

/**
 * Gap above the stage (from the top of the content area) and, symmetrically, between
 * the periods band and the events under it, so even a full pile never touches it (px).
 */
export const STAGE_GAP_PX = 16

/** Distance from the bottom of the content area to the time axis line (px). Tick labels sit below it. */
export const TIMELINE_AXIS_BOTTOM_PX = 30

/** Length of minor tick marks hanging below the time axis (px). */
export const TIMELINE_MINOR_TICK_HEIGHT_PX = 4

/** Length of major tick marks hanging below the time axis (px). */
export const TIMELINE_MAJOR_TICK_HEIGHT_PX = 8

/**
 * Height of the time axis above the stage floor (px): event markers sit on it,
 * labels and interval bands start from it. The stage ends this far below the axis so
 * markers centred on the axis are not clipped.
 */
export const STAGE_AXIS_PX = 14

/** Total height of the timeline navigator strip below the content area (px). */
export const TIMELINE_NAVIGATOR_HEIGHT_PX = 80
/**
 * On small screens (a phone), the navigator is lower: its window, ruler and landmarks
 * only, without the date labels and the handle hanging among them (px).
 */
export const TIMELINE_NAVIGATOR_COMPACT_HEIGHT_PX = 40
/** Compact navigator: the ruler's ticks hang in this much room under the window (px) */
export const TIMELINE_NAVIGATOR_COMPACT_RULER_PX = 7

/**
 * Grip at the end of the handle hanging from the navigator's window, among the date
 * labels, like the handle of a hand lens (px).
 */
export const TIMELINE_NAVIGATOR_GRIP_WIDTH_PX = 18
export const TIMELINE_NAVIGATOR_GRIP_HEIGHT_PX = 13
/** Gap between the grip and the navigator's bottom edge (px). */
export const TIMELINE_NAVIGATOR_GRIP_BOTTOM_PX = 4
/** Date labels closer than this to the grip's centre are hidden under it (px). */
export const TIMELINE_NAVIGATOR_GRIP_LABEL_CLEARANCE_PX = 32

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
export const NAVIGATOR_MILESTONE_ICON_SIZE_PX = 30
export const NAVIGATOR_MILESTONE_ICON_COMPACT_SIZE_PX = 22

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

/** The editorial tiers an event can name in events.jsonc (`importance`). */
export const EVENT_IMPORTANCES: readonly EventImportance[] = [1, 2, 3, 4]

/**
 * Widest view, in years across the screen, at which an event of each tier is drawn
 * (Infinity: at every zoom). In years rather than zoom levels, so the thresholds hold
 * if the zoom scale changes.
 */
export const EVENT_IMPORTANCE_MAX_VIEW_SPAN_YEARS: Readonly<
	Record<EventImportance, number>
> = {
	1: Number.POSITIVE_INFINITY,
	2: 1_000_000_000,
	3: 100_000_000,
	4: 6_000,
}

/** How far a hovered (or selected) event card lifts; its talon stretches by the same amount. */
export const EVENT_CARD_HOVER_LIFT_PX = 6

/** Minimum width of an event card unfolded to show its description (px). */
export const EVENT_CARD_EXPANDED_WIDTH = 300

/** Height of the image band at the top of an unfolded event card; a whole image is at most this tall (px). */
export const EVENT_CARD_IMAGE_BAND_PX = 120

/** Margin on each side of an image shown whole in an unfolded card (px). */
export const EVENT_CARD_IMAGE_INSET_X_PX = 12

/** Gap between an unfolded card's image and its text (px). */
export const EVENT_CARD_IMAGE_GAP_PX = 8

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

/** Width of a folded event card (px). */
export const EVENT_CARD_WIDTH = 200
/**
 * Gap kept between a folded event card and the viewport sides (px), so its border is
 * not lost against the screen edge. It shrinks when the card's talon is closer to the
 * edge than that: the talon always ends inside its card.
 */
export const EVENT_CARD_EDGE_MARGIN_PX = 2
/** Thickest event card border (a selected card's), kept clear of the talon inside it (px). */
export const EVENT_CARD_BORDER_PX = 2
/** Event card height: one title line + one date line. Matches EventCard. */
export const EVENT_CARD_HEIGHT = 50
/**
 * Gap between stacked cards of overlapping events when there is room: each card stays
 * whole, and the talons of the cards above show in the gaps. When the pile doesn't fit
 * the available height, the lane step shrinks the step until the cards overlap like
 * a deck, just as much as needed.
 */
export const EVENT_LANE_PEEK_GAP_PX = 8
/**
 * How far a pile that has room may stretch its lane step to use the free height, as a
 * multiple of the natural step (card height + EVENT_LANE_PEEK_GAP_PX): large piles
 * breathe and show more of each talon, while panning only causes small jumps (which
 * glide, see --event-settle in EventCard.svelte).
 *
 * Setting it to Infinity gives "full fill": every pile spread evenly over the whole
 * height. Not chosen for now (TODO #27): a pile then rescales whenever an event enters
 * or leaves it while panning, two-card piles end up far apart with very long talons,
 * unfolded cards high up have less room, and side-by-side piles get different steps.
 */
export const EVENT_LANE_MAX_STRETCH = 1.5
/**
 * Minimum talon length under a lane-0 card, the same for every shape: the hill band,
 * then a peek gap. Every card hangs on a talon, above its hill when it has one; a pile
 * with room stretches that gap like the others (see computePileSpacing). In a pile, the
 * band it leaves under the cards is where each talon is seen reaching its date.
 */
export const EVENT_CONNECTOR_MIN_HEIGHT_PX =
	EVENT_HILL_HEIGHT_PX + EVENT_LANE_PEEK_GAP_PX
/**
 * Stacking of event cards: every card at rest shares EVENT_Z_INDEX_BASE, and the pile's
 * depth comes from the painting order (see sortLayoutsForPainting), so it holds however
 * high the pile; hovered and selected cards come above.
 */
export const EVENT_Z_INDEX_BASE = 980
export const EVENT_Z_INDEX_HOVERED = 999
export const EVENT_Z_INDEX_SELECTED = 1000

/** Thickness of an event's talon line (px). */
export const EVENT_TALON_WIDTH_PX = 2.5
/** Width of the invisible area around a talon that selects its event when clicked (px). */
export const EVENT_TALON_HIT_WIDTH_PX = 12
/**
 * z-index range of the hills' click areas (narrower hills higher, see getHillHitZIndex),
 * below the talons (EVENT_Z_INDEX_BASE - 100) and the cards.
 */
export const EVENT_HILL_HIT_Z_INDEX_MIN = 800
export const EVENT_HILL_HIT_Z_INDEX_MAX = 879

/**
 * Hatch angle of each event's hill, cycled in chronological order (see eventInks.ts),
 * so two overlapping margins never hatch the same way.
 */
export const EVENT_HATCH_ANGLES_DEG = [
	45, -45, 15, 90, -15, 0, 60, -60,
] as const

/**
 * Part of a hill drawn beyond each viewport side (px): a hill can be far wider than the
 * screen, so only its visible part (plus this margin) is drawn.
 */
export const EVENT_HILL_VIEW_MARGIN_PX = 40

/**
 * Flight to an event (timelineFlight.ts): how far out it zooms on its way (ρ of van Wijk
 * and Nuij's path, √2 as in Google Earth and d3), and how long it takes: in step with
 * the path's length (ms per unit, a zoom by e^ρ), within bounds (ms).
 */
export const FLIGHT_RHO = Math.SQRT2
export const FLIGHT_MS_PER_PATH_UNIT = 200
export const FLIGHT_MIN_MS = 700
export const FLIGHT_MAX_MS = 2_400

/** Share of the screen's width an event's dates (margins included) take when flown to. */
export const FLIGHT_FIT_RATIO = 0.6
