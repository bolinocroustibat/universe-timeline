import * as Sentry from "@sentry/sveltekit"
import { readDataFile } from "#lib/server/dataFiles.js"
import type { Event, GeologicalPeriod } from "#lib/types/index.js"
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
	try {
		const [events, periods] = await Promise.all([
			card.eventId !== null ? readDataFile<Event>(fetch, "/events.jsonc") : [],
			card.periodId !== null
				? readDataFile<GeologicalPeriod>(fetch, "/geologicalPeriods.jsonc")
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
