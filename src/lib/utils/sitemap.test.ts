import { describe, expect, test } from "bun:test"
import { buildRobotsTxt, buildSitemap } from "#lib/utils/sitemap.js"

const origin = "https://example.org"

describe("buildSitemap", () => {
	const sitemap = buildSitemap(origin, { events: [1, 77], periods: [33] })
	const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
		(match) => match[1],
	)

	test("lists each locale's timeline, events and geological periods", () => {
		expect(locs).toEqual([
			"https://example.org/en",
			"https://example.org/fr",
			"https://example.org/en?event=1",
			"https://example.org/fr?event=1",
			"https://example.org/en?event=77",
			"https://example.org/fr?event=77",
			"https://example.org/en?period=33",
			"https://example.org/fr?period=33",
		])
	})

	test("gives each URL its versions in every locale", () => {
		const entry = sitemap
			.split("\n")
			.find((line) => line.includes("<loc>https://example.org/fr?event=77<"))
		expect(entry).toContain(
			'<xhtml:link rel="alternate" hreflang="en" href="https://example.org/en?event=77"/>',
		)
		expect(entry).toContain(
			'<xhtml:link rel="alternate" hreflang="fr" href="https://example.org/fr?event=77"/>',
		)
	})

	test("is a sitemap document", () => {
		expect(sitemap.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(
			true,
		)
		expect(sitemap).toContain(
			'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
		)
		expect(sitemap.trimEnd().endsWith("</urlset>")).toBe(true)
	})
})

describe("buildRobotsTxt", () => {
	test("allows everything and points to the sitemap", () => {
		expect(buildRobotsTxt(origin)).toBe(
			"User-agent: *\nAllow: /\n\nSitemap: https://example.org/sitemap.xml\n",
		)
	})
})
