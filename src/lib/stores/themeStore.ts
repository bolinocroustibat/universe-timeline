import { writable } from "svelte/store"
import { safeGetItem, safeSetItem } from "#lib/utils/safeStorage.js"

export type ColorScheme = "dark" | "light"

const STORAGE_KEY = "colorScheme"

function applyColorScheme(scheme: ColorScheme) {
	if (typeof document === "undefined") return
	document.documentElement.setAttribute("data-theme", scheme)
}

const getInitialColorScheme = (): ColorScheme => {
	if (typeof window !== "undefined") {
		const saved = safeGetItem(STORAGE_KEY)
		if (saved === "light" || saved === "dark") {
			return saved
		}
	}
	return "dark"
}

export const colorScheme = writable<ColorScheme>(getInitialColorScheme())

export function toggleColorScheme() {
	colorScheme.update((scheme) => (scheme === "dark" ? "light" : "dark"))
}

if (typeof window !== "undefined") {
	applyColorScheme(getInitialColorScheme())

	colorScheme.subscribe((scheme) => {
		safeSetItem(STORAGE_KEY, scheme)
		applyColorScheme(scheme)
	})
}
