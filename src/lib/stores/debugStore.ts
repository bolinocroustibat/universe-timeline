import { writable } from "svelte/store"
import { safeGetItem, safeSetItem } from "#lib/utils/safeStorage.js"
import { PUBLIC_DEBUG } from "$app/env/public"

const STORAGE_KEY = "debugEnabled"

/**
 * Debug mode exists only where PUBLIC_DEBUG is "true": elsewhere (production) neither
 * the header toggle nor the panel is shown, whatever was saved in the browser.
 */
export const debugAvailable = PUBLIC_DEBUG === "true"

const getInitialDebugEnabled = (): boolean => {
	if (!debugAvailable) return false
	if (typeof window !== "undefined") {
		const saved = safeGetItem(STORAGE_KEY)
		if (saved === "false") return false
	}
	return true
}

export const debugEnabled = writable(getInitialDebugEnabled())

export function toggleDebugEnabled() {
	debugEnabled.update((enabled) => debugAvailable && !enabled)
}

if (typeof window !== "undefined" && debugAvailable) {
	debugEnabled.subscribe((enabled) => {
		safeSetItem(STORAGE_KEY, String(enabled))
	})
}
