import { KEYBOARD_ZOOM_REPEAT_MS } from "#lib/constants/index.js"

const ZOOM_IN_KEYS = new Set(["ArrowUp", "+", "="])
const ZOOM_OUT_KEYS = new Set(["ArrowDown", "-", "_"])

/** Zoom levels a key adds: +1 zooms in, -1 zooms out, null for any other key. */
export function getKeyboardZoomStep(key: string): -1 | 1 | null {
	if (ZOOM_IN_KEYS.has(key)) return 1
	if (ZOOM_OUT_KEYS.has(key)) return -1
	return null
}

/**
 * Whether a zoom key's press zooms now: a first press always does, a held key's
 * auto-repeat only once `KEYBOARD_ZOOM_REPEAT_MS` have passed since the last level.
 */
export function shouldKeyboardZoom(
	repeat: boolean,
	now: number,
	lastZoomTime: number,
): boolean {
	return !repeat || now - lastZoomTime >= KEYBOARD_ZOOM_REPEAT_MS
}
