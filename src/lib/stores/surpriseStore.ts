import { writable } from "svelte/store"

/**
 * Presses on the die (Surprise me), counted: shared by its two buttons, the header's on
 * large screens and the navigation dock's on small ones (see DockTools). Content draws
 * an event on each new press and asks Main to fly to it.
 */
export const surpriseRequests = writable(0)

export function requestSurprise(): void {
	surpriseRequests.update((count) => count + 1)
}
