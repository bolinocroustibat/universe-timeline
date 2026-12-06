import { describe, expect, test } from "bun:test"
import {
	detectLocale,
	localePath,
	parseAcceptLanguage,
} from "#lib/utils/locale.js"

describe("detectLocale", () => {
	test("takes the first supported language, regional variants included", () => {
		expect(detectLocale(["fr-FR", "en-US"])).toBe("fr")
		expect(detectLocale(["de-DE", "fr-CA", "en"])).toBe("fr")
		expect(detectLocale(["en-GB", "fr"])).toBe("en")
	})

	test("falls back to English", () => {
		expect(detectLocale(["de", "es"])).toBe("en")
		expect(detectLocale([])).toBe("en")
		expect(detectLocale(undefined)).toBe("en")
	})
})

describe("parseAcceptLanguage", () => {
	test("lists the header's languages, without their weights", () => {
		expect(parseAcceptLanguage("fr-FR,fr;q=0.9,en;q=0.8")).toEqual([
			"fr-FR",
			"fr",
			"en",
		])
		expect(detectLocale(parseAcceptLanguage("de-DE,en;q=0.9,fr;q=0.8"))).toBe(
			"en",
		)
	})

	test("handles a missing header", () => {
		expect(parseAcceptLanguage("")).toEqual([])
		expect(parseAcceptLanguage(null)).toEqual([])
	})
})

describe("localePath", () => {
	test("prefixes the locale and keeps the query string", () => {
		expect(localePath("fr")).toBe("/fr")
		expect(localePath("en", "?at=1969&zoom=40")).toBe("/en?at=1969&zoom=40")
	})
})
