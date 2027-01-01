import { writable } from "svelte/store"
import type { DebugSections } from "#lib/utils/debugSnapshot.js"

/**
 * The debug panel shows when the page's URL has `debug` (`/fr?debug`), in every
 * environment, production included. Main.svelte keeps the flag in the URL it rewrites,
 * and drops it when the panel is closed. Read in the browser only.
 */
export const debugEnabled = writable(
	typeof window !== "undefined" &&
		new URLSearchParams(window.location.search).has("debug"),
)

/**
 * Sections published by components that hold their own state (events, geological
 * periods), shown in the debug panel next to the viewport data. Only filled while
 * debug mode is on.
 */
export const contentDebug = writable<DebugSections>({})
