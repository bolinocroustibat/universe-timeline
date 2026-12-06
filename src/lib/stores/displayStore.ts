import { writable } from "svelte/store"
import { isSmallScreen } from "#lib/constants/index.js"
import { safeGetItem, safeSetItem } from "#lib/utils/safeStorage.js"

// Initial display settings: the saved ones, or else geological periods shown, except on
// a small screen, where their band would leave too little height for the events
const getInitialDisplaySettings = () => {
	if (typeof window !== "undefined") {
		const saved = safeGetItem("displaySettings")
		if (saved) {
			try {
				const parsed = JSON.parse(saved)
				return {
					showGeologicalPeriods:
						parsed.showGeologicalPeriods ?? parsed.showPeriods ?? true,
				}
			} catch (e) {
				console.warn("Failed to parse display settings from localStorage:", e)
			}
		}
	}
	return {
		showGeologicalPeriods: typeof window === "undefined" || !isSmallScreen(),
	}
}

// Create the display settings store
export const displaySettings = writable(getInitialDisplaySettings())

// Subscribe to changes and save to localStorage
if (typeof window !== "undefined") {
	displaySettings.subscribe((settings) => {
		safeSetItem("displaySettings", JSON.stringify(settings))
	})
}
