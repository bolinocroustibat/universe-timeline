<script lang="ts">
import { currentLocale } from "#lib/stores/localeStore.js"
import { bindPointerClick } from "#lib/utils/pointerClickOrDrag.js"

/**
 * Small square "×" in the top-right corner of an open event card or period popover,
 * so it is obvious how to close it (clicking the title or outside also works).
 */

interface Props {
	onClose: () => void
	/** Stroke colour of the cross; the muted text colour by default */
	color?: string
}

let { onClose, color }: Props = $props()

const label = { en: "Close", fr: "Fermer" }

// Pointer clicks go through bindPointerClick: the timeline captures the pointer on
// pointerdown, which retargets the click event. This only handles keyboard activation,
// whose synthetic click has detail === 0.
function handleKeyboardClick(event: MouseEvent): void {
	if (event.detail === 0) onClose()
}
</script>

<button
	type="button"
	class="close-button absolute top-1.5 right-1.5 z-10 grid h-6 w-6 place-items-center cursor-pointer text-muted transition-colors duration-200 hover:text-foreground focus:outline-none focus-visible:ring-1 focus-visible:ring-accent"
	style={color ? `color: ${color}` : undefined}
	aria-label={label[$currentLocale]}
	title={label[$currentLocale]}
	use:bindPointerClick={onClose}
	onclick={handleKeyboardClick}
>
	<svg class="h-3.5 w-3.5" viewBox="0 0 14 14" aria-hidden="true">
		<path d="M2.5 2.5l9 9M11.5 2.5l-9 9" stroke="currentColor" stroke-width="1.5" stroke-linecap="square" />
	</svg>
</button>

<style>
	.close-button:hover {
		background: color-mix(in srgb, currentColor 12%, transparent);
	}
</style>
