import { SUPPORTED_LOCALES } from "#lib/utils/locale.js"
import { version } from "$app/env"
import { assets, immutable } from "$app/manifest"
import { self } from "$app/service-worker"

/**
 * Offline support for the installed app. Hashed build files never change, so they are
 * served from the cache; everything else (pages, events.jsonc, icons) comes from the
 * network when it can, so a deploy shows at once, and from the cache when offline.
 */

const CACHE = `cache-${version}`
const FONTS_CACHE = "fonts"
const FONT_HOSTS = new Set(["fonts.googleapis.com", "fonts.gstatic.com"])

const IMMUTABLE = new Set(immutable.map(({ path }) => `/${path}`))
const PRECACHE = [
	...IMMUTABLE,
	...assets
		.map(({ path }) => `/${path}`)
		.filter((path) => !/\/\./.test(path) && !path.startsWith("/images/")),
	...SUPPORTED_LOCALES.map((locale) => `/${locale}`),
]

self.addEventListener("install", (event) => {
	event.waitUntil(
		caches
			.open(CACHE)
			.then((cache) => cache.addAll(PRECACHE))
			.then(() => self.skipWaiting()),
	)
})

self.addEventListener("activate", (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) =>
				Promise.all(
					keys
						.filter((key) => key !== CACHE && key !== FONTS_CACHE)
						.map((key) => caches.delete(key)),
				),
			)
			.then(() => self.clients.claim()),
	)
})

const isCacheable = (response: Response): boolean =>
	response.ok || response.type === "opaque"

const cacheFirst = async (
	request: Request,
	cacheName: string,
): Promise<Response> => {
	const cache = await caches.open(cacheName)
	const cached = await cache.match(request)
	if (cached) return cached
	const response = await fetch(request)
	if (isCacheable(response)) await cache.put(request, response.clone())
	return response
}

const networkFirst = async (request: Request): Promise<Response> => {
	const cache = await caches.open(CACHE)
	try {
		const response = await fetch(request)
		if (response.ok) await cache.put(request, response.clone())
		return response
	} catch (error) {
		// A page is cached without its ?at=…&zoom=… view
		const cached = await cache.match(request, {
			ignoreSearch: request.mode === "navigate",
		})
		if (cached) return cached
		throw error
	}
}

self.addEventListener("fetch", (event) => {
	const { request } = event
	if (request.method !== "GET") return
	const url = new URL(request.url)

	if (FONT_HOSTS.has(url.hostname)) {
		event.respondWith(cacheFirst(request, FONTS_CACHE))
	} else if (url.origin === self.location.origin) {
		event.respondWith(
			IMMUTABLE.has(url.pathname)
				? cacheFirst(request, CACHE)
				: networkFirst(request),
		)
	}
})
