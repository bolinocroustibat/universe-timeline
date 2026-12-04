import { TIME_CONSTANTS } from "#lib/constants/index.js"
import type { Event, GeologicalPeriod } from "#lib/types/index.js"
import {
	type GeologicalPeriodSource,
	resolveGeologicalPeriodColors,
} from "#lib/utils/geologicalPeriodColors.js"
import { extendPresentDayPeriods } from "#lib/utils/presentDayPeriods.js"

export async function fetchGeologicalPeriods(): Promise<GeologicalPeriod[]> {
	try {
		const response = await fetch("/geologicalPeriods.jsonc")
		if (!response.ok) {
			throw new Error("Failed to fetch geological periods")
		}
		const raw = (await response.json()) as GeologicalPeriodSource[]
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
		// `await` so a JSON parse error is caught below instead of rejecting the caller
		return (await response.json()) as Event[]
	} catch (error) {
		console.error("Error loading events:", error)
		return []
	}
}
