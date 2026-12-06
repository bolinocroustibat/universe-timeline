import { TIME_CONSTANTS } from "#lib/constants/index.js"
import type { Event, GeologicalPeriod } from "#lib/types/index.js"
import {
	type GeologicalPeriodSource,
	resolveGeologicalPeriodColors,
} from "#lib/utils/geologicalPeriodColors.js"
import { parseJsonc } from "#lib/utils/jsonc.js"
import { extendPresentDayPeriods } from "#lib/utils/presentDayPeriods.js"

/**
 * Fetches and parses a data file from static/. Throws on a network failure, an HTTP
 * error or invalid JSONC, so the caller can show an error state and report it.
 */
async function fetchDataFile<T>(path: string): Promise<T> {
	const response = await fetch(path)
	if (!response.ok) {
		throw new Error(`Failed to fetch ${path}: HTTP ${response.status}`)
	}
	return parseJsonc<T>(await response.text())
}

export async function fetchGeologicalPeriods(): Promise<GeologicalPeriod[]> {
	const raw = await fetchDataFile<GeologicalPeriodSource[]>(
		"/geologicalPeriods.jsonc",
	)
	return extendPresentDayPeriods(
		resolveGeologicalPeriodColors(raw),
		TIME_CONSTANTS.END_YEAR,
	)
}

export async function fetchEvents(): Promise<Event[]> {
	return fetchDataFile<Event[]>("/events.jsonc")
}
