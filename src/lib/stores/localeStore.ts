import { writable } from "svelte/store"
import type { SupportedLocales } from "#lib/types/index.js"
import { safeGetItem, safeSetItem } from "#lib/utils/safeStorage.js"

// Get initial locale from localStorage or default to English
const getInitialLocale = (): SupportedLocales => {
	if (typeof window !== "undefined") {
		const savedLocale = safeGetItem("locale")
		if (savedLocale === "fr" || savedLocale === "en") {
			return savedLocale
		}
	}
	return "en"
}

// Create the locale store
export const currentLocale = writable<SupportedLocales>(getInitialLocale())

// Subscribe to changes and save to localStorage
if (typeof window !== "undefined") {
	currentLocale.subscribe((selectedLocale) => {
		safeSetItem("locale", selectedLocale)
		// Keep <html lang> in sync for screen readers, hyphenation and translation tools
		document.documentElement.lang = selectedLocale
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
