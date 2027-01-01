<script lang="ts">
import DescriptionText from "#lib/components/main/content/DescriptionText.svelte"
import SourcesNote from "#lib/components/main/content/SourcesNote.svelte"
import { TIME_CONSTANTS } from "#lib/constants/index.js"
import { currentLocale } from "#lib/stores/localeStore.js"
import type { DescriptionLink } from "#lib/utils/descriptionLinks.js"
import { DETAIL_POPOVER_Z_INDEX } from "#lib/utils/detailPopoverLayout.js"
import { formatGeologicalPeriodSpan } from "#lib/utils/geologicalAgeFormat.js"
import type {
	GeologicalPeriodUnfoldedGeometry,
	GeologicalPeriodWithLayout,
} from "#lib/utils/geologicalPeriodLayout.js"
import { bindDismissClick } from "#lib/utils/pointerClickOrDrag.js"

/**
 * A selected geological period, unfolded in place: the band itself, in its own tint, at
 * its own place, grown down to show its name, its dates with their margins and its
 * description and sources. Its side is drawn in a darker shade of its colour, like the thickness of
 * a raised slab. Rendered at the content level, so it can reach over the events below.
 */

interface Props {
	layout: GeologicalPeriodWithLayout
	geometry: GeologicalPeriodUnfoldedGeometry
	/** Any click inside closes it, as a click outside does (see bindDismissClick) */
	onClose: () => void
	/** A link in the description to another card */
	onLinkClick: (link: DescriptionLink) => void
}

let { layout, geometry, onClose, onLinkClick }: Props = $props()

const tint = $derived(
	`color-mix(in srgb, ${layout.color || "#3d4558"} var(--theme-period-tint), var(--theme-background))`,
)
const label = $derived(layout.name[$currentLocale])
const description = $derived(layout.description[$currentLocale])
const sources = $derived(layout.sources ?? [])

// The height is estimated from the text's length; once rendered, the band shrinks to
// what its title and text really take, never shorter than the band itself. Both are
// measured inside their padded boxes, which the band's flex column never squeezes, so
// the band can grow again when its text does (another language, a narrower band)
/** The title block's top padding, the text's padding, the band's 2px borders (px) */
const CHROME_Y = 16 + 8 + 16 + 2 * 2
let titleRect: DOMRectReadOnly | undefined = $state()
let textRect: DOMRectReadOnly | undefined = $state()
const contentHeight = $derived(
	titleRect && titleRect.height > 0
		? Math.ceil(titleRect.height + (textRect?.height ?? 0)) + CHROME_Y
		: 0,
)
const height = $derived(
	contentHeight === 0
		? geometry.height
		: Math.min(geometry.height, Math.max(geometry.minHeight, contentHeight)),
)
const span = $derived(
	formatGeologicalPeriodSpan({
		start: layout.start,
		startUncertainty: layout.startUncertainty,
		end: layout.end,
		endUncertainty: layout.endUncertainty,
		presentYear: TIME_CONSTANTS.END_YEAR,
		locale: $currentLocale,
	}),
)
</script>

<div
	data-geological-period-popover
	role="dialog"
	aria-label={label}
	class="period-unfolded absolute flex flex-col border-2 border-accent pointer-events-auto"
	{@attach bindDismissClick(onClose)}
	style="--tint: {tint}; left: {geometry.x}px; top: {geometry.top}px; width: {geometry.width}px; height: {height}px; z-index: {DETAIL_POPOVER_Z_INDEX};"
>
	<div class="shrink-0 px-4 pt-4" bind:contentRect={titleRect}>
		<div class="font-serif font-semibold text-[17px] leading-[1.4] line-clamp-2 text-foreground">
			{label}
		</div>
		<div class="font-serif text-[13px] leading-[1.7] font-semibold text-foreground/80">{span}</div>
	</div>
	{#if description}
		<div
			data-scrollable
			class="min-h-0 flex-1 overflow-y-auto px-4 pt-2 pb-4 text-[12.5px] leading-relaxed text-foreground/90"
		>
			<div bind:contentRect={textRect}>
				<DescriptionText text={description} {onLinkClick} />
				<SourcesNote {sources} />
			</div>
		</div>
	{/if}
</div>

<style>
	/* The band raised off the strata: its side is its own colour, darkened */
	.period-unfolded {
		background: var(--tint);
		box-shadow: 5px 5px 0 color-mix(in srgb, var(--tint) 62%, black);
	}
</style>
