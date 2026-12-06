<script lang="ts">
import { onMount } from "svelte"
import { fade } from "svelte/transition"
import { FORCED_LANDSCAPE_MEDIA } from "#lib/constants/index.js"
import { currentLocale } from "#lib/stores/localeStore.js"

/**
 * "Turn your device" hint, drawn like an atlas diagram: on a touch device held upright,
 * where the app is turned sideways (`.landscape-required` in app.css), a phone drawn in
 * ink turns a quarter to the left, the way to hold it to read the timeline. Shown once
 * per session; it fades out after a few turns, on a tap, or as soon as the device is
 * turned. It lies outside the turned container, so it is drawn upright.
 */

/** Touch devices only: a narrow desktop window can't be turned */
const HINT_MEDIA = `${FORCED_LANDSCAPE_MEDIA} and (pointer: coarse)`
const SEEN_KEY = "rotate-hint-seen"
/** One turn of the phone (ms); matches the `rotate-hint-turn` animation */
const TURN_MS = 1800
const TURN_COUNT = 3

let visible = $state(false)

function dismiss(): void {
	visible = false
}

onMount(() => {
	const media = window.matchMedia(HINT_MEDIA)
	let seen = false
	try {
		seen = window.sessionStorage.getItem(SEEN_KEY) === "1"
	} catch {
		// Storage blocked: the hint may show again on reload
	}
	if (!media.matches || seen) return

	visible = true
	try {
		window.sessionStorage.setItem(SEEN_KEY, "1")
	} catch {
		// Storage blocked: nothing to remember
	}

	const handleChange = (): void => {
		if (!media.matches) dismiss()
	}
	media.addEventListener("change", handleChange)
	const timer = setTimeout(dismiss, TURN_MS * TURN_COUNT + 400)
	return () => {
		media.removeEventListener("change", handleChange)
		clearTimeout(timer)
	}
})

const messages = {
	en: { title: "Turn your device", subtitle: "The timeline reads sideways" },
	fr: {
		title: "Tournez votre appareil",
		subtitle: "La frise se lit à l'horizontale",
	},
}
</script>

{#if visible}
	<button
		type="button"
		class="fixed inset-0 z-[3000] flex cursor-pointer flex-col items-center justify-center gap-4 bg-background text-foreground"
		style="--turn-ms: {TURN_MS}ms; --turn-count: {TURN_COUNT};"
		aria-label={messages[$currentLocale].title}
		onclick={dismiss}
		transition:fade={{ duration: 250 }}
	>
		<svg
			class="h-32 w-32"
			viewBox="0 0 120 120"
			fill="none"
			stroke="currentColor"
			stroke-linecap="round"
			stroke-linejoin="round"
			aria-hidden="true"
		>
			<!-- A quarter-turn arrow, dotted like a diagram's motion line -->
			<path d="M 70 14 A 46 46 0 0 0 14 70" stroke-width="1.2" stroke-dasharray="2 3.5" />
			<path d="M 9 63 L 14 71 L 20 64" stroke-width="1.2" />
			<!-- The phone. Its screen shows the timeline as the app draws it while the
			     device is upright (turned a quarter right): the axis along the left edge,
			     ticks hanging left of it, cards to its right. Turning the phone a quarter
			     left brings the axis to the bottom, the right way up. -->
			<g class="rotate-hint-phone">
				<rect x="44" y="28" width="32" height="64" rx="5" stroke-width="1.6" class="fill-background" />
				<rect x="48" y="35" width="24" height="50" rx="1.5" stroke-width="0.8" />
				<line x1="57" y1="88.5" x2="63" y2="88.5" stroke-width="1" />
				<line x1="53" y1="38" x2="53" y2="82" stroke-width="1" />
				{#each [42, 52, 62, 72] as y (y)}
					<line x1="50.5" y1={y} x2="53" y2={y} stroke-width="0.8" />
				{/each}
				<rect x="57" y="42" width="5" height="9" stroke-width="0.8" />
				<rect x="63" y="58" width="5" height="9" stroke-width="0.8" />
				<line x1="53" y1="46.5" x2="57" y2="46.5" stroke-width="0.6" />
				<line x1="53" y1="62.5" x2="63" y2="62.5" stroke-width="0.6" />
			</g>
		</svg>
		<span class="flex flex-col items-center gap-1 font-serif">
			<span class="text-base">{messages[$currentLocale].title}</span>
			<span class="text-sm italic text-muted">{messages[$currentLocale].subtitle}</span>
		</span>
	</button>
{/if}

<style>
	/* Upright, a quarter turn to the left, a pause held sideways, then back */
	.rotate-hint-phone {
		transform-box: view-box;
		transform-origin: 60px 60px;
		animation: rotate-hint-turn var(--turn-ms) ease-in-out var(--turn-count);
	}

	@keyframes rotate-hint-turn {
		0%,
		15% {
			transform: rotate(0deg);
		}
		45%,
		85% {
			transform: rotate(-90deg);
		}
		100% {
			transform: rotate(0deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.rotate-hint-phone {
			animation: none;
		}
	}
</style>
