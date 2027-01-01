import * as Sentry from "@sentry/sveltekit"
import type { Event, GeologicalPeriod } from "#lib/types/index.js"
import { parseJsonc } from "#lib/utils/jsonc.js"
import { getLinkPreview } from "#lib/utils/linkPreview.js"
import { isSupportedLocale } from "#lib/utils/locale.js"
import { parseTimelineUrl } from "#lib/utils/timelineUrl.js"
import type { PageServerLoad } from "./$types"

/**
 * The preview of a shared link (`?event=<id>` or `?period=<id>`), rendered in the page's
 * head: link previews don't run the JavaScript that opens the card.
 */
export const load: PageServerLoad = async ({ url, params, fetch }) => {
	const locale = isSupportedLocale(params.lang) ? params.lang : "en"
	const { eventId, periodId } = parseTimelineUrl(url.searchParams)
	const card = { eventId: eventId ?? null, periodId: periodId ?? null }
	const read = async <T>(path: string): Promise<T[]> => {
		const response = await fetch(path)
		if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`)
		return parseJsonc<T[]>(await response.text())
	}
	try {
		const [events, periods] = await Promise.all([
			card.eventId !== null ? read<Event>("/events.jsonc") : [],
			card.periodId !== null
				? read<GeologicalPeriod>("/geologicalPeriods.jsonc")
				: [],
		])
		return {
			preview: getLinkPreview(card, { events, periods }, locale, url.origin),
		}
	} catch (error) {
		Sentry.captureException(error, { tags: { area: "link-preview" } })
		return {
			preview: getLinkPreview(
				card,
				{ events: [], periods: [] },
				locale,
				url.origin,
			),
		}
	}
}
