import { localePath, SUPPORTED_LOCALES } from "#lib/utils/locale.js"

/**
 * The sitemap: each locale's timeline, then each event's and geological period's link,
 * every URL with its versions in the other locales (`hreflang`), so search engines find
 * the cards, which no link in the page's HTML points to.
 */
export function buildSitemap(
	origin: string,
	ids: { events: readonly number[]; periods: readonly number[] },
): string {
	const searches = [
		"",
		...ids.events.map((id) => `?event=${id}`),
		...ids.periods.map((id) => `?period=${id}`),
	]
	const url = (search: string): string => {
		const alternates = SUPPORTED_LOCALES.map(
			(locale) =>
				`<xhtml:link rel="alternate" hreflang="${locale}" href="${origin}${localePath(locale, search)}"/>`,
		).join("")
		return SUPPORTED_LOCALES.map(
			(locale) =>
				`<url><loc>${origin}${localePath(locale, search)}</loc>${alternates}</url>`,
		).join("\n")
	}
	return [
		'<?xml version="1.0" encoding="UTF-8"?>',
		'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
		...searches.map(url),
		"</urlset>",
		"",
	].join("\n")
}

/** robots.txt: everything may be crawled, and where the sitemap is */
export function buildRobotsTxt(origin: string): string {
	return `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`
}
