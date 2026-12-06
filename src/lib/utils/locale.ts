import type { SupportedLocales } from "#lib/types/index.js"

export const SUPPORTED_LOCALES: readonly SupportedLocales[] = ["en", "fr"]

/** Cookie holding the locale the user picked, read by the server to redirect `/` */
export const LOCALE_COOKIE = "locale"

export const isSupportedLocale = (value: unknown): value is SupportedLocales =>
	value === "fr" || value === "en"

/**
 * First supported language among the preferred ones ("fr-CA" counts as French), or
 * English.
 */
export function detectLocale(
	languages: readonly string[] | undefined,
): SupportedLocales {
	for (const language of languages ?? []) {
		const code = language.slice(0, 2).toLowerCase()
		if (isSupportedLocale(code)) return code
	}
	return "en"
}

/**
 * The languages of an `Accept-Language` header, in its order ("fr-FR,fr;q=0.9,en;q=0.8"
 * → ["fr-FR", "fr", "en"]). Browsers list them most preferred first, so the `q` weights
 * are not needed.
 */
export function parseAcceptLanguage(header: string | null): string[] {
	if (!header) return []
	return header
		.split(",")
		.map((part) => part.split(";")[0].trim())
		.filter((tag) => tag !== "")
}

/**
 * The timeline's path in a locale, keeping the view's query string: `/fr?at=…&zoom=…`.
 */
export function localePath(locale: SupportedLocales, search = ""): string {
	return `/${locale}${search}`
}
