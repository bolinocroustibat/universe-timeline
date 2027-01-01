<script lang="ts">
import { fade } from "svelte/transition"
import { currentLocale } from "#lib/stores/localeStore.js"
import type { CardImage } from "#lib/types/index.js"
import { getCardImageUrls } from "#lib/utils/cardImage.js"

/**
 * A card's image shown whole, over the whole app, on a darkened page, with its description
 * as a caption. A click anywhere or Escape closes it.
 *
 * It is moved out of the timeline, into the app's root container: inside a card it would
 * be clipped by it, and a click on it would reach the timeline, which would pan or close
 * the card. The root container is the one turned sideways on a phone held upright, so
 * the image is turned with the app.
 */

interface Props {
	image: CardImage
	onClose: () => void
}

let { image, onClose }: Props = $props()

const text = {
	close: { en: "Close the image", fr: "Fermer l'image" },
}

const urls = $derived(getCardImageUrls(image))

function toRoot(node: HTMLElement): () => void {
	const root = document.querySelector(".landscape-required") ?? document.body
	root.appendChild(node)
	return () => node.remove()
}

let closeButton: HTMLButtonElement | undefined = $state()

$effect(() => {
	closeButton?.focus()
})

// In the capture phase, before Main.svelte's own Escape, which would also close the card
function handleKeydown(event: KeyboardEvent): void {
	if (event.key !== "Escape") return
	event.stopPropagation()
	onClose()
}
</script>

<svelte:window onkeydowncapture={handleKeydown} />

<div
	{@attach toRoot}
	role="dialog"
	aria-modal="true"
	aria-label={image.alt[$currentLocale]}
	class="fixed inset-0 z-[9500] flex items-center justify-center bg-background/90 p-6 cursor-zoom-out"
	transition:fade={{ duration: 150 }}
	onclick={onClose}
	onkeydown={() => {}}
	tabindex="-1"
>
	<img
		src={urls.large}
		alt={image.alt[$currentLocale]}
		class="max-h-full max-w-full object-contain shadow-[var(--theme-card-shadow-raised)]"
	/>
	<p
		aria-hidden="true"
		class="absolute inset-x-0 bottom-6 mx-auto w-fit max-w-[min(48rem,calc(100%-3rem))] rounded-sm bg-background/85 px-3 py-2 text-center text-sm leading-snug text-foreground"
	>
		{image.alt[$currentLocale]}
	</p>
	<button
		type="button"
		bind:this={closeButton}
		class="absolute top-3 right-3 grid size-8 place-items-center cursor-pointer text-2xl text-muted transition-colors hover:text-foreground focus:outline-none focus-visible:ring-1 focus-visible:ring-accent"
		aria-label={text.close[$currentLocale]}
		title={text.close[$currentLocale]}
		onclick={onClose}
	>
		×
	</button>
</div>
