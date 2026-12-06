<script lang="ts">
import DetailPopover from "#lib/components/main/content/DetailPopover.svelte"
import { currentLocale } from "#lib/stores/localeStore.js"
import {
	DETAIL_POPOVER_MAX_SCROLL_HEIGHT,
	DETAIL_POPOVER_Z_INDEX,
} from "#lib/utils/detailPopoverLayout.js"
import {
	type GeologicalPeriodWithLayout,
	getGeologicalPeriodPopoverLayout,
} from "#lib/utils/geologicalPeriodLayout.js"

interface Props {
	layout: GeologicalPeriodWithLayout
	zoneHeight: number
	contentHeight: number
	leftEdgeYear: number
	rightEdgeYear: number
	yearsPerPixel: number
	viewportWidth: number
	onClose: () => void
}

let {
	layout,
	zoneHeight,
	contentHeight,
	leftEdgeYear,
	rightEdgeYear,
	yearsPerPixel,
	viewportWidth,
	onClose,
}: Props = $props()

const label = $derived(layout.name[$currentLocale])
const description = $derived(layout.description[$currentLocale])

const detailParts = $derived(
	description
		? {
				title: label,
				description,
			}
		: null,
)

const popoverLayout = $derived(
	getGeologicalPeriodPopoverLayout({
		layout,
		zoneHeight,
		leftEdgeYear,
		rightEdgeYear,
		yearsPerPixel,
		viewportWidth,
		contentHeight,
		isSelected: true,
		detailParts,
	}),
)

const descriptionMaxHeight = DETAIL_POPOVER_MAX_SCROLL_HEIGHT
</script>

{#if popoverLayout && detailParts}
	<DetailPopover
		parts={detailParts}
		layout={popoverLayout}
		zIndex={DETAIL_POPOVER_Z_INDEX}
		ariaLabel={label}
		dataGeologicalPeriodPopover
		{descriptionMaxHeight}
		{onClose}
	/>
{/if}
