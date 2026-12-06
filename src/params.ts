import { defineParams } from "@sveltejs/kit/params"
import { isSupportedLocale } from "#lib/utils/locale.js"

export const params = defineParams({
	// `[lang=locale]`: only the supported locales, so `/de` is a 404
	locale: (param: string) => (isSupportedLocale(param) ? param : undefined),
})
