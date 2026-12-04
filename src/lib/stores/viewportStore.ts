import { writable } from "svelte/store"

/** Years represented by one CSS pixel along the timeline (0 until the viewport is measured). */
export const yearsPerPixel = writable(0)
