/**
 * localStorage wrappers that never throw.
 *
 * Accessing localStorage can throw when storage is blocked (some private modes,
 * disabled cookies/site data). Stores read it at module load, so an uncaught
 * error there would break the whole app instead of just losing preferences.
 */
export function safeGetItem(key: string): string | null {
	if (typeof window === "undefined") return null

	try {
		return window.localStorage.getItem(key)
	} catch {
		return null
	}
}

export function safeSetItem(key: string, value: string): void {
	if (typeof window === "undefined") return

	try {
		window.localStorage.setItem(key, value)
	} catch {
		// Storage unavailable or full: preferences simply won't persist
	}
}
