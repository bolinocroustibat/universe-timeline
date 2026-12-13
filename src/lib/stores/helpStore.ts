import { writable } from "svelte/store"

/**
 * The help drawer's state, shared by its two buttons: the header's on large screens,
 * the navigation dock's on small ones (see DockTools).
 */
export const helpOpen = writable(false)

/** On a first visit, a halo points out the help button until the first click */
export const helpHinted = writable(false)

/** Closes the help and gives focus back to whichever help button is shown */
export function closeHelp(): void {
	helpOpen.set(false)
	const buttons = document.querySelectorAll<HTMLButtonElement>(
		"button[aria-controls=help-drawer]",
	)
	for (const button of buttons) {
		if (button.offsetParent !== null) {
			button.focus()
			return
		}
	}
}

export function toggleHelp(): void {
	let open = false
	helpOpen.update((value) => {
		open = value
		return value
	})
	if (open) closeHelp()
	else helpOpen.set(true)
}
