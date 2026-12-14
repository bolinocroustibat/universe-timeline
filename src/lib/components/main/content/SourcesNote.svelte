<script lang="ts">
import { currentLocale } from "#lib/stores/localeStore.js"
import type { Source } from "#lib/types/index.js"
import { formatEventSourceLabel } from "#lib/utils/sourcesFormat.js"

/**
 * The sources of an unfolded event card or period, as a footnote under its description:
 * small grey links, opening in a new tab. formatSourcesLine writes the same text, to
 * measure it.
 */

interface Props {
	sources: Source[]
}

let { sources }: Props = $props()
</script>

{#if sources.length > 0}
	<p class="mt-2.5 border-t border-foreground/15 pt-1.5 text-[10px] leading-normal text-muted">
		Sources{$currentLocale === "fr" ? " :" : ":"}
		{#each sources as source, index (source.url)}
			{#if index > 0}<span aria-hidden="true">{" · "}</span>{/if}<a
				href={source.url}
				target="_blank"
				rel="noopener noreferrer"
				class="underline decoration-muted/50 underline-offset-2 transition-colors hover:text-foreground"
				>{formatEventSourceLabel(source.label, $currentLocale)}</a
			>
		{/each}
	</p>
{/if}
