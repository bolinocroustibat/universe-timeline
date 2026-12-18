export type SupportedLocales = "en" | "fr"

export type LocalizedText = {
	[key in SupportedLocales]: string
}

export interface GeologicalPeriod {
	id: number
	parentPeriodId: number | null
	start: number
	end: number
	/**
	 * Start boundary uncertainty in years. The geological period could have started between
	 * (start - startUncertainty/2) and (start + startUncertainty/2).
	 * For example: if start = -538800000 and startUncertainty = 600000,
	 * the start boundary range is from -539100000 to -538500000 (±300,000 years).
	 */
	startUncertainty: number
	/**
	 * End boundary uncertainty in years. The geological period could have ended between
	 * (end - endUncertainty/2) and (end + endUncertainty/2).
	 * For example: if end = -251902000 and endUncertainty = 24000,
	 * the end boundary range is from -251914000 to -251890000 (±12,000 years).
	 *
	 * Note: For geological periods that end at the present day (end = 2015 in the source data), endUncertainty is 0.
	 * Such periods are stretched to the current year at load time (see extendPresentDayPeriods).
	 */
	endUncertainty: number
	duration: number
	name: LocalizedText
	description: LocalizedText
	color: string
	/** Optional references for its dates and colour, shown as a footnote when unfolded */
	sources?: Source[]
}
/** Names of the eight event inks of the Atlas palette (`--ink-0` … `--ink-7` in app.css, in this order). */
export type EventInk =
	| "vermilion"
	| "indigo"
	| "ochre"
	| "verdigris"
	| "violet"
	| "madder"
	| "bistre"
	| "graphite"

/**
 * Editorial tier of an event: 1, the landmarks, is drawn at every zoom; 2 to 4 only
 * once the view is narrow enough (`EVENT_IMPORTANCE_MAX_VIEW_SPAN_YEARS`). 4 is the
 * detail of human history, drawn once the screen spans a few millennia.
 */
export type EventImportance = 1 | 2 | 3 | 4

/**
 * A reference backing an event's or a period's dates and text: a Wikipedia article, a
 * paper (via doi.org), a chart.
 */
export interface Source {
	label: string
	url: string
}

/**
 * A real image at the top of an unfolded event card (never on a folded one), credited
 * in its sources note. Its files are in static/images/events: `file`, 600 px wide (less
 * when the original is smaller), in the card, and the same name ending in `-large`, at
 * most 1600 px, shown whole when the image is clicked.
 */
export interface CardImage {
	/** WebP file name, in static/images/events */
	file: string
	/** Size of `file` (px), so its box is known before it loads */
	width: number
	height: number
	/**
	 * Show it whole (a manuscript, a map, a portrait-shaped photo) instead of cropped to
	 * the card's image band
	 */
	fit?: "contain"
	alt: LocalizedText
	author: string
	/** "public domain", "CC0", or a Creative Commons licence ("CC BY 4.0", "CC BY-SA 3.0 IGO", "CC BY-SA 2.0 UK") */
	licence: string
	/** The page its author and licence were checked on, linked from the credit */
	url: string
}

interface EventBase {
	id: number
	importance: EventImportance
	/**
	 * Optional ink of the event's card and talon, one of the Atlas palette.
	 * Absent: an ink is picked automatically, cycling in chronological order.
	 */
	ink?: EventInk
	name: LocalizedText
	description: LocalizedText
	/** Optional references, shown as a footnote under the unfolded card's description. */
	sources?: Source[]
	/** Optional image at the top of the unfolded card */
	image?: CardImage
}

/**
 * An event that happens at one date.
 *
 * Uncertainties, here and in `LastingEvent`, are the full width of the range in
 * years, centred on the date (as for geological periods): `date = -3600000000` with
 * `dateUncertainty = 500000000` spans -3850000000 to -3350000000 (±250 million years).
 * 0 or null: the date is fixed.
 */
export interface PointEvent extends EventBase {
	date: number
	dateUncertainty: number | null
	/**
	 * Uncertainty of the event's distance to the present, not of its place among its
	 * neighbours (full width, in years): shown as "± …" on the card, without a hill. The
	 * Big Bang's: the age of the universe is known to ± 20 million years, but the early
	 * universe's events are dated from it, so they would shift with it.
	 */
	ageUncertainty?: number
	startDate?: never
	endDate?: never
}

/** An event that lasts from `startDate` to `endDate`, each bound with its own uncertainty. */
export interface LastingEvent extends EventBase {
	startDate: number
	startUncertainty: number | null
	endDate: number
	endUncertainty: number | null
	date?: never
	dateUncertainty?: never
}

/** An event from events.jsonc: either a single date or a lasting one, never both. */
export type Event = PointEvent | LastingEvent

export interface TimelineTick {
	year: number
	position: number
}
