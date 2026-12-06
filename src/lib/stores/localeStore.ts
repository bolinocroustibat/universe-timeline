import { writable } from "svelte/store"
import type { SupportedLocales } from "#lib/types/index.js"
import { LOCALE_COOKIE } from "#lib/utils/locale.js"

/**
 * The page's locale. The `/fr` or `/en` path decides it: +layout.svelte sets it from
 * the route, on the server (before anything renders) and after each navigation.
 */
export const currentLocale = writable<SupportedLocales>("en")

const ONE_YEAR_S = 60 * 60 * 24 * 365

/**
 * Remember the locale the user picked, so `/` sends them back to it. A cookie, not
 * localStorage: the server reads it to redirect.
 */
export function rememberLocale(locale: SupportedLocales): void {
	if (typeof document === "undefined") return
	// biome-ignore lint/suspicious/noDocumentCookie: one plain cookie, no need for the Cookie Store API (not in every browser)
	document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=${ONE_YEAR_S}; samesite=lax`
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
