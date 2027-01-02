import { readDataFile } from "#lib/server/dataFiles.js"
import type { Event, GeologicalPeriod } from "#lib/types/index.js"
import { buildSitemap } from "#lib/utils/sitemap.js"
import type { RequestHandler } from "./$types"

export const GET: RequestHandler = async ({ fetch, url }) => {
	const [events, periods] = await Promise.all([
		readDataFile<Pick<Event, "id">>(fetch, "/events.jsonc"),
		readDataFile<Pick<GeologicalPeriod, "id">>(
			fetch,
			"/geologicalPeriods.jsonc",
		),
	])
	const sitemap = buildSitemap(url.origin, {
		events: events.map((event) => event.id),
		periods: periods.map((period) => period.id),
	})
	return new Response(sitemap, {
		headers: {
			"content-type": "application/xml; charset=utf-8",
			"cache-control": "public, max-age=3600",
		},
	})
}
