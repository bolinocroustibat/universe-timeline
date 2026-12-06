import { redirect } from "@sveltejs/kit"
import {
	detectLocale,
	isSupportedLocale,
	LOCALE_COOKIE,
	localePath,
	parseAcceptLanguage,
} from "#lib/utils/locale.js"
import type { PageServerLoad } from "./$types"

/**
 * `/` sends to `/fr` or `/en`: the locale the user picked (cookie), else the browser's
 * language. Temporary (307), as the target depends on the visitor.
 */
export const load: PageServerLoad = ({ cookies, request }) => {
	const saved = cookies.get(LOCALE_COOKIE)
	const locale = isSupportedLocale(saved)
		? saved
		: detectLocale(parseAcceptLanguage(request.headers.get("accept-language")))
	redirect(307, localePath(locale))
}
