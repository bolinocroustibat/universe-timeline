/** Must stay in sync with the portrait media query in app.css */
export const FORCED_LANDSCAPE_MEDIA =
	"(max-width: 1024px) and (orientation: portrait)"

export function isForcedLandscape(): boolean {
	return window.matchMedia(FORCED_LANDSCAPE_MEDIA).matches
}

/**
 * A small screen: a phone, held either way round. The opposite of the "large screen"
 * media query in app.css, `(min-width: 40rem) and (min-height: 30rem)`; must stay in
 * sync with it. (A list rather than `not (…)`, which older browsers don't read.)
 */
export const SMALL_SCREEN_MEDIA =
	"(max-width: 39.99rem), (max-height: 29.99rem)"

export function isSmallScreen(): boolean {
	return window.matchMedia(SMALL_SCREEN_MEDIA).matches
}
