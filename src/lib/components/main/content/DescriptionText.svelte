<script lang="ts">
import {
	type DescriptionLink,
	type DescriptionSegment,
	parseDescriptionLinks,
} from "#lib/utils/descriptionLinks.js"

/**
 * A card's description, its links to other cards (descriptionLinks.ts) as links to their
 * URL: a click flies to that card and opens it, a click that opens a new tab (middle
 * button, Ctrl or Cmd) opens it there.
 */

interface Props {
	text: string
	onLinkClick: (link: DescriptionLink) => void
}

let { text, onLinkClick }: Props = $props()

const segments = $derived(parseDescriptionLinks(text))

function handleClick(event: MouseEvent, segment: DescriptionSegment): void {
	if (
		!segment.link ||
		event.button !== 0 ||
		event.metaKey ||
		event.ctrlKey ||
		event.shiftKey
	)
		return
	event.preventDefault()
	onLinkClick(segment.link)
}
</script>

{#each segments as segment, index (index)}{#if segment.link}<a
			href="?{segment.link.kind}={segment.link.id}"
			class="underline decoration-dotted decoration-foreground/50 underline-offset-2 transition-colors hover:decoration-foreground hover:decoration-solid"
			onclick={(event) => handleClick(event, segment)}>{segment.text}</a
		>{:else}{segment.text}{/if}{/each}
