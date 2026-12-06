import * as Sentry from "@sentry/sveltekit"
import { handleErrorWithSentry, sentryHandle } from "@sentry/sveltekit"
import { type Handle, sequence } from "@sveltejs/kit/hooks"
import { isSupportedLocale } from "#lib/utils/locale.js"
import { PUBLIC_ENV, PUBLIC_SENTRY_DSN } from "$app/env/public"

const sentryEnvironment = PUBLIC_ENV

Sentry.init({
	dsn: PUBLIC_SENTRY_DSN,
	enabled: Boolean(PUBLIC_SENTRY_DSN) && sentryEnvironment !== "local",
	environment: sentryEnvironment,
	release: __APP_VERSION__,
	tracesSampleRate: 1.0,
	// uncomment the line below to enable Spotlight (https://spotlightjs.com)
	// spotlight: import.meta.env.DEV,
})

/** The Google tag block in app.html, between its start/end marker comments. */
const GOOGLE_TAG_BLOCK =
	/[ \t]*<!-- google-tag:start[\s\S]*?<!-- google-tag:end -->\n?/

/**
 * Loads the Google tag in production only, so local and staging visits are not
 * counted. In production the block is kept (only its marker comments go).
 */
const googleTagHandle: Handle = ({ event, resolve }) =>
	resolve(event, {
		transformPageChunk: ({ html }) =>
			PUBLIC_ENV === "production"
				? html.replace(/[ \t]*<!-- google-tag:(start|end)[^>]*-->\n?/g, "")
				: html.replace(GOOGLE_TAG_BLOCK, ""),
	})

/** `<html lang>` (English in app.html) from the /fr or /en path */
const langHandle: Handle = ({ event, resolve }) => {
	const lang = event.params.lang
	const locale = isSupportedLocale(lang) ? lang : "en"
	return resolve(event, {
		transformPageChunk: ({ html }) =>
			html.replace('<html lang="en">', `<html lang="${locale}">`),
	})
}

// If you have custom handlers, make sure to place them after `sentryHandle()` in the `sequence` function.
export const handle = sequence(sentryHandle(), googleTagHandle, langHandle)

// If you have a custom error handler, pass it to `handleErrorWithSentry`
export const handleError = handleErrorWithSentry()
