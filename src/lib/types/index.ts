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
	image: string | null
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

export interface Event {
	id: number
	parentPeriodId: number | null
	/**
	 * Optional ink of the event's card and talon, one of the Atlas palette.
	 * Absent: an ink is picked automatically, cycling in chronological order.
	 */
	ink?: EventInk
	date: number
	/**
	 * Date uncertainty in years. The event could have occurred between
	 * (date - dateUncertainty/2) and (date + dateUncertainty/2).
	 * For example: if date = -3600000000 and dateUncertainty = 500000000,
	 * the event range is from -3850000000 to -3350000000 (±250 million years).
	 *
	 * For an event that lasts (`endDate` set), this is the uncertainty of its start.
	 * 0 or null: the date (or start) is fixed.
	 */
	dateUncertainty: number | null
	/**
	 * Optional end of an event that lasts, in the same unit as `date`, which is then
	 * its start. Absent or null: the event happens at `date`.
	 */
	endDate?: number | null
	/**
	 * Uncertainty of `endDate` in years, like `dateUncertainty` for the start
	 * (centred on `endDate`). 0, null or absent: the end is fixed.
	 */
	endUncertainty?: number | null
	name: LocalizedText
	description: LocalizedText
	image: string
}

export interface TimelineTick {
	year: number
	position: number
}
