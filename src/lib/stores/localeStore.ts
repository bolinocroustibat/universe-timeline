import { writable } from "svelte/store"
import type { SupportedLocales } from "#lib/types/index.js"
import { safeGetItem, safeSetItem } from "#lib/utils/safeStorage.js"

const STORAGE_KEY = "locale"

const isSupportedLocale = (value: unknown): value is SupportedLocales =>
	value === "fr" || value === "en"

/**
 * First supported language among the browser's preferred ones ("fr-CA" counts as
 * French), or English. Mirrors the inline script in app.html, which picks the same
 * locale before the app loads.
 */
export function detectLocale(
	languages: readonly string[] | undefined,
): SupportedLocales {
	for (const language of languages ?? []) {
		const code = language.slice(0, 2).toLowerCase()
		if (isSupportedLocale(code)) return code
	}
	return "en"
}

// The locale the user picked, if any, else the browser's language
const getInitialLocale = (): SupportedLocales => {
	if (typeof window === "undefined") return "en"
	const saved = safeGetItem(STORAGE_KEY)
	if (isSupportedLocale(saved)) return saved
	return detectLocale(navigator.languages ?? [navigator.language])
}

export const currentLocale = writable<SupportedLocales>(getInitialLocale())

/**
 * Switch to a locale chosen by the user and remember it. A detected locale is not
 * saved, so it keeps following the browser until the user picks one.
 */
export function selectLocale(locale: SupportedLocales): void {
	safeSetItem(STORAGE_KEY, locale)
	currentLocale.set(locale)
}

if (typeof window !== "undefined") {
	currentLocale.subscribe((locale) => {
		// Keep <html lang> in sync for screen readers, hyphenation and translation tools
		document.documentElement.lang = locale
	})
}

// Helper function to get locale name
export function getLocaleName(locale: SupportedLocales): string {
	switch (locale) {
		case "en":
			return "English"
		case "fr":
			return "Français"
		default:
			return "English"
	}
}
