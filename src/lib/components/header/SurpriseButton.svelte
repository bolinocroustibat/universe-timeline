<script lang="ts">
import { currentLocale } from "#lib/stores/localeStore.js"
import { requestSurprise } from "#lib/stores/surpriseStore.js"

/**
 * Surprise me: flies to an event drawn at random and unfolds its card. One square
 * button drawn like the strata toggle (StrataToggle): a die's face with five pips, big
 * enough to read as a die at the button's size.
 */

/** `onRequest`: called after the press, e.g. to close the help the button sits in */
let { onRequest }: { onRequest?: () => void } = $props()

const label = { en: "Surprise me", fr: "Surprends-moi" }

function handleClick(): void {
	requestSurprise()
	onRequest?.()
}

/** The five pips, in a 24×24 box */
const PIPS: [number, number][] = [
	[8, 8],
	[16, 8],
	[12, 12],
	[8, 16],
	[16, 16],
]
</script>

<button
	type="button"
	class="surprise-button grid h-[26px] w-8 place-items-center border border-border cursor-pointer transition-colors duration-200 focus:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-accent"
	aria-label={label[$currentLocale]}
	title={label[$currentLocale]}
	onclick={handleClick}
>
	<svg class="h-[18px] w-[18px] overflow-visible" viewBox="0 0 24 24" fill="none" aria-hidden="true">
		<rect x="3.5" y="3.5" width="17" height="17" rx="3" stroke="currentColor" stroke-width="1.3"></rect>
		{#each PIPS as [cx, cy] (`${cx}-${cy}`)}
			<circle {cx} {cy} r="1.75" fill="currentColor"></circle>
		{/each}
	</svg>
</button>

<style>
	/* The strata toggle's hidden state (StrataToggle.svelte): faded until hovered */
	.surprise-button {
		color: var(--theme-muted);
		opacity: 0.55;
	}

	.surprise-button:hover {
		color: var(--theme-foreground);
		opacity: 1;
	}

	.surprise-button:active {
		background: color-mix(in srgb, var(--theme-accent) 16%, transparent);
	}
</style>
