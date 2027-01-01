import {
	DEFAULT_ZOOM_LEVEL,
	MAX_ZOOM_LEVEL,
	TIME_CONSTANTS,
} from "#lib/constants/index.js"

/**
 * The timeline's view as written in the URL, so it can be shared and survives a reload:
 * `?at=-4540000000&zoom=8&event=3`. `at` is the calendar year at the centre of the screen
 * (so a link doesn't depend on the screen width), `event` / `period` the id of the open
 * event card or geological period. `debug` (no value) shows the debug panel.
 */
export type TimelineUrlState = {
	centerYear?: number
	zoomLevel?: number
	eventId?: number
	periodId?: number
	debug?: true
}

const parsePositiveInteger = (value: string | null): number | undefined => {
	if (value === null || !/^\d+$/.test(value)) return undefined
	const number = Number(value)
	return number > 0 ? number : undefined
}

/**
 * Reads the view from a URL's search params. Any invalid parameter is left out, so a
 * mistyped link still opens the timeline, with the default for that value.
 */
export function parseTimelineUrl(searchParams: {
	get(name: string): string | null
}): TimelineUrlState {
	const state: TimelineUrlState = {}

	const zoom = parsePositiveInteger(searchParams.get("zoom"))
	if (zoom !== undefined && zoom <= MAX_ZOOM_LEVEL) state.zoomLevel = zoom

	const atText = searchParams.get("at")
	const at =
		atText === null || atText.trim() === "" ? Number.NaN : Number(atText)
	if (Number.isFinite(at)) {
		state.centerYear = Math.min(
			TIME_CONSTANTS.END_YEAR,
			Math.max(TIME_CONSTANTS.START_YEAR, at),
		)
	}

	const eventId = parsePositiveInteger(searchParams.get("event"))
	if (eventId !== undefined) state.eventId = eventId
	const periodId = parsePositiveInteger(searchParams.get("period"))
	if (periodId !== undefined) state.periodId = periodId
	if (searchParams.get("debug") !== null) state.debug = true

	return state
}

/**
 * Writes the view as a query string, without the "?": `at` rounded to the year a pixel
 * covers (so URLs stay short and don't change for sub-pixel moves), then `zoom`, then
 * `event` or `period`, then `debug`. Empty for the default view: the timeline's start at
 * the default zoom, with nothing open and no debug panel.
 */
export function formatTimelineUrl({
	centerYear,
	zoomLevel,
	yearsPerPixel,
	isDefaultPosition,
	eventId,
	periodId,
	debug,
}: {
	centerYear: number
	zoomLevel: number
	yearsPerPixel: number
	/** The view is where the timeline opens by default (its start) */
	isDefaultPosition: boolean
	eventId: number | null
	periodId: number | null
	/** The debug panel is shown */
	debug: boolean
}): string {
	const params = new URLSearchParams()
	const isDefaultView = isDefaultPosition && zoomLevel === DEFAULT_ZOOM_LEVEL

	if (!isDefaultView) {
		const step = yearsPerPixel > 1 ? yearsPerPixel : 1
		params.set("at", String(Math.round(Math.round(centerYear / step) * step)))
		params.set("zoom", String(zoomLevel))
	}
	if (eventId !== null) params.set("event", String(eventId))
	else if (periodId !== null) params.set("period", String(periodId))

	// A bare flag, not "debug=": URLSearchParams would add the "="
	const query = params.toString()
	if (!debug) return query
	return query ? `${query}&debug` : "debug"
}

/** The open event or geological period, as written in the URL (null when none) */
export type TimelineUrlCard = {
	eventId: number | null
	periodId: number | null
}

/**
 * How to write the next URL in the browser's history: a new entry when the open card
 * changes (opened, closed or another one), so Back returns to it; in place otherwise
 * (pan, zoom), and when no card has been written yet (`written` null: the link's).
 */
export function getTimelineHistoryMode(
	written: TimelineUrlCard | null,
	next: TimelineUrlCard,
): "push" | "replace" {
	if (written === null) return "replace"
	return written.eventId !== next.eventId || written.periodId !== next.periodId
		? "push"
		: "replace"
}
