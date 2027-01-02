import { TIME_CONSTANTS } from "#lib/constants/index.js"
import { SITE_DESCRIPTION, SITE_TITLE } from "#lib/constants/site.js"
import type {
	Event,
	GeologicalPeriod,
	SupportedLocales,
} from "#lib/types/index.js"
import { stripDescriptionLinks } from "#lib/utils/descriptionLinks.js"
import { formatEventDate } from "#lib/utils/eventDateFormat.js"
import { formatGeologicalPeriodSpan } from "#lib/utils/geologicalAgeFormat.js"
import type { TimelineUrlCard } from "#lib/utils/timelineUrl.js"

/** What a link shows when shared (Open Graph and Twitter tags) and to search engines */
export type LinkPreview = {
	title: string
	description: string
	image: { url: string; width: number; height: number; alt: string } | null
	/** The card's query (`?event=<id>`, `?period=<id>`), empty for the site: the page's canonical URL */
	search: string
}

/** The page's `<title>`: the open card's name before the site's title */
export function getPageTitle(
	cardName: string | null,
	locale: SupportedLocales,
): string {
	return cardName === null
		? SITE_TITLE[locale]
		: `${cardName} — ${SITE_TITLE[locale]}`
}

/** Longest description in a preview: previews cut theirs around 200 characters */
export const LINK_PREVIEW_DESCRIPTION_MAX = 200

/** Cuts a text at the last word that fits in `max` characters, with an ellipsis */
export function truncateText(text: string, max: number): string {
	if (text.length <= max) return text
	const cut = text.slice(0, max - 1)
	const lastSpace = cut.lastIndexOf(" ")
	return `${(lastSpace > 0 ? cut.slice(0, lastSpace) : cut).replace(/[\s,;:.–-]+$/, "")}…`
}

/**
 * The preview of a link to the timeline: the open event (with its image, if it has one)
 * or geological period, its date as on its card before its description, else the
 * site's. `origin` makes the image URL absolute, as
 * previews require.
 */
type PreviewPeriod = Pick<
	GeologicalPeriod,
	| "id"
	| "name"
	| "description"
	| "start"
	| "startUncertainty"
	| "end"
	| "endUncertainty"
>

export function getLinkPreview(
	card: TimelineUrlCard,
	data: { events: readonly Event[]; periods: readonly PreviewPeriod[] },
	locale: SupportedLocales,
	origin: string,
): LinkPreview {
	const event =
		card.eventId !== null
			? data.events.find((candidate) => candidate.id === card.eventId)
			: undefined
	const period =
		!event && card.periodId !== null
			? data.periods.find((candidate) => candidate.id === card.periodId)
			: undefined
	const describe = (date: string, description: string): string =>
		truncateText(
			`${date} — ${stripDescriptionLinks(description)}`,
			LINK_PREVIEW_DESCRIPTION_MAX,
		)

	if (event) {
		const { date, margin } = formatEventDate(event, locale)
		const image = event.image
		return {
			title: event.name[locale],
			description: describe(`${date}${margin}`, event.description[locale]),
			image: image
				? {
						url: `${origin}/images/events/${image.file}`,
						width: image.width,
						height: image.height,
						alt: image.alt[locale],
					}
				: null,
			search: `?event=${event.id}`,
		}
	}
	if (period) {
		const span = formatGeologicalPeriodSpan({
			start: period.start,
			startUncertainty: period.startUncertainty,
			end: period.end,
			endUncertainty: period.endUncertainty,
			presentYear: TIME_CONSTANTS.END_YEAR,
			locale,
		})
		return {
			title: period.name[locale],
			description: describe(span, period.description[locale]),
			image: null,
			search: `?period=${period.id}`,
		}
	}
	return {
		title: SITE_TITLE[locale],
		description: SITE_DESCRIPTION[locale],
		image: null,
		search: "",
	}
}
