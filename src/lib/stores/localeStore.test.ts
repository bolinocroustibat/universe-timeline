import { describe, expect, test } from "bun:test"
import { detectLocale } from "#lib/stores/localeStore.js"

describe("detectLocale", () => {
	test("takes the first supported browser language, regional variants included", () => {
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
