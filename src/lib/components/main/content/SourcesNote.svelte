<script lang="ts">
import { currentLocale } from "#lib/stores/localeStore.js"
import type { CardImage, Source } from "#lib/types/index.js"
import {
	formatImageLicence,
	getImageLicenceUrl,
	IMAGE_MODIFIED,
} from "#lib/utils/cardImage.js"
import { formatEventSourceLabel } from "#lib/utils/sourcesFormat.js"

/**
 * The sources of an unfolded event card or period, as a footnote under its description:
 * small grey links, opening in a new tab. A card's image is credited on a line of its
 * own. formatSourcesLine and formatImageCreditLine write the same text, to measure it.
 */

interface Props {
	sources: Source[]
	image?: CardImage
}

let { sources, image }: Props = $props()

const linkClass =
	"underline decoration-muted/50 underline-offset-2 transition-colors hover:text-foreground"
const licenceUrl = $derived(image ? getImageLicenceUrl(image.licence) : null)
</script>

{#if sources.length > 0 || image}
	<p class="mt-2.5 border-t border-foreground/15 pt-1.5 text-[9px] leading-normal text-muted">
		{#if sources.length > 0}
			<span class="block">
				Sources{$currentLocale === "fr" ? " :" : ":"}
				{#each sources as source, index (source.url)}
					{#if index > 0}<span aria-hidden="true">{" · "}</span>{/if}<a
						href={source.url}
						target="_blank"
						rel="noopener noreferrer"
						class={linkClass}>{formatEventSourceLabel(source.label, $currentLocale)}</a
					>
				{/each}
			</span>
		{/if}
		{#if image}
			<span class="block">
				Image{$currentLocale === "fr" ? " :" : ":"}
				<a href={image.url} target="_blank" rel="noopener noreferrer" class={linkClass}
					>{image.author}</a
				>{" · "}{#if licenceUrl}<a
						href={licenceUrl}
						target="_blank"
						rel="noopener noreferrer"
						class={linkClass}>{formatImageLicence(image.licence, $currentLocale)}</a
					>{:else}{formatImageLicence(image.licence, $currentLocale)}{/if}{" · "}{IMAGE_MODIFIED[
					$currentLocale
				]}
			</span>
		{/if}
	</p>
{/if}
