import { writable } from "svelte/store"
import { safeGetItem, safeSetItem } from "#lib/utils/safeStorage.js"

// Get initial display settings from localStorage or default to showing both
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
		showGeologicalPeriods: true,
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
