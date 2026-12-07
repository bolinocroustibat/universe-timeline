import { writable } from "svelte/store"

/** Chrome's install event (Android, desktop), not in the DOM typings */
interface BeforeInstallPromptEvent extends Event {
	prompt(): Promise<void>
	userChoice: Promise<{ outcome: "accepted" | "dismissed" }>
}

/**
 * How the app can be installed from here: through the browser's own prompt (Chrome,
 * Edge), by hand from Safari's share sheet (iOS has no install API), or not at all
 * (already installed, or a browser that cannot).
 */
export type InstallMode = "prompt" | "ios" | null

export const installMode = writable<InstallMode>(null)

let deferredPrompt: BeforeInstallPromptEvent | null = null

const isStandalone = (): boolean =>
	window.matchMedia("(display-mode: standalone)").matches ||
	(navigator as Navigator & { standalone?: boolean }).standalone === true

/** iPhone, iPod, or an iPad (which says it is a Mac, but has touch) */
const isIos = (): boolean =>
	/iPhone|iPad|iPod/.test(navigator.userAgent) ||
	(/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)

// Listened to from the first import, as Chrome may fire it before the header mounts
if (typeof window !== "undefined" && !isStandalone()) {
	if (isIos()) installMode.set("ios")
	window.addEventListener("beforeinstallprompt", (event) => {
		event.preventDefault()
		deferredPrompt = event as BeforeInstallPromptEvent
		installMode.set("prompt")
	})
	window.addEventListener("appinstalled", () => {
		deferredPrompt = null
		installMode.set(null)
	})
}

/** Opens the browser's install prompt; the prompt can be shown only once */
export async function promptInstall(): Promise<void> {
	if (!deferredPrompt) return
	const prompt = deferredPrompt
	deferredPrompt = null
	await prompt.prompt()
	const { outcome } = await prompt.userChoice
	if (outcome === "accepted") installMode.set(null)
}
