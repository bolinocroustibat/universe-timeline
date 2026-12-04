import { TIME_CONSTANTS } from "#lib/constants/index.js"
import type { Event, GeologicalPeriod } from "#lib/types/index.js"
import {
	type GeologicalPeriodSource,
	resolveGeologicalPeriodColors,
} from "#lib/utils/geologicalPeriodColors.js"
import { parseJsonc } from "#lib/utils/jsonc.js"
import { extendPresentDayPeriods } from "#lib/utils/presentDayPeriods.js"

export async function fetchGeologicalPeriods(): Promise<GeologicalPeriod[]> {
	try {
		const response = await fetch("/geologicalPeriods.jsonc")
		if (!response.ok) {
			throw new Error("Failed to fetch geological periods")
		}
		const raw = parseJsonc<GeologicalPeriodSource[]>(await response.text())
		return extendPresentDayPeriods(
			resolveGeologicalPeriodColors(raw),
			TIME_CONSTANTS.END_YEAR,
		)
	} catch (error) {
		console.error("Error loading geological periods:", error)
		return []
	}
}

export async function fetchEvents(): Promise<Event[]> {
	try {
		const response = await fetch("/events.jsonc")
		if (!response.ok) {
			throw new Error("Failed to fetch events")
		}
		// Parsed here (not returned as a promise) so a syntax error is caught below
		return parseJsonc<Event[]>(await response.text())
	} catch (error) {
		console.error("Error loading events:", error)
		return []
	}
}
