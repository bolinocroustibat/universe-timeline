<script lang="ts">
import { fade } from "svelte/transition"
import { SITE_TITLE } from "#lib/constants/site.js"
import { currentLocale } from "#lib/stores/localeStore.js"

/**
 * The site's title, on small screens where there is no header: shown over the top of
 * the timeline when the page opens, then faded out after a few seconds.
 */

const SHOWN_MS = 3500

let shown = $state(false)
$effect(() => {
	shown = true
	const timer = setTimeout(() => {
		shown = false
	}, SHOWN_MS)
	return () => clearTimeout(timer)
})
</script>

{#if shown}
	<h1
		class="pointer-events-none absolute top-3 left-[var(--dock-inline)] z-[1000] bg-background/80 px-2 py-0.5 font-serif text-lg font-semibold tracking-tight text-foreground large:hidden"
		out:fade={{ duration: 600 }}
	>
		{SITE_TITLE[$currentLocale]}
	</h1>
{/if}
