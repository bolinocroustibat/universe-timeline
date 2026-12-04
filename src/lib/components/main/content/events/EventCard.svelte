<script lang="ts">
import DetailPopover from "#lib/components/main/content/DetailPopover.svelte"
import { EVENT_CARD_MIN_BOTTOM_OFFSET_PX } from "#lib/constants/index.js"
import { currentLocale } from "#lib/stores/localeStore.js"
import type { DetailContentParts } from "#lib/utils/detailContentFit.js"
import {
	DETAIL_POPOVER_MAX_SCROLL_HEIGHT,
	estimateDetailPopoverHeight,
	getBottomAnchoredDetailPopoverLayout,
	getDetailPopoverWidth,
} from "#lib/utils/detailPopoverLayout.js"
import type { EventLayout } from "#lib/utils/eventLayout.js"
import {
	EVENT_CARD_HEIGHT,
	EVENT_CARD_WIDTH,
	EVENT_Z_INDEX_BASE,
	EVENT_Z_INDEX_HOVERED,
	EVENT_Z_INDEX_MAX_DEFAULT,
	EVENT_Z_INDEX_SELECTED,
} from "#lib/utils/eventLayout.js"
import { formatDate } from "#lib/utils/formatters.js"
import { bindPointerClick } from "#lib/utils/pointerClickOrDrag.js"

/**
 * Atlas-style event: a numbered marker on the time axis, a leader line and a label.
 *
 * Three shapes, by on-screen width of the date uncertainty:
 * - "point": no visible uncertainty → numbered marker
 * - "range": uncertainty narrower than the label → hatched bracket on the axis + marker
 * - "interval": uncertainty wider than the label → the event becomes a band holding its label
 */
type EventShape = "point" | "range" | "interval"

interface Props {
	layout: EventLayout
	/** Chronological number shown on the marker */
	number: number
	zoneHeight: number
	viewportWidth: number
	isTopCard: boolean
	isHovered: boolean
	onCardClick: (eventId: number) => void
	onCardHover: (eventId: number | null) => void
}

let {
	layout,
	number,
	zoneHeight,
	viewportWidth,
	isTopCard,
	isHovered,
	onCardClick,
	onCardHover,
}: Props = $props()

const AXIS = EVENT_CARD_MIN_BOTTOM_OFFSET_PX
const MARKER_SIZE = 20
const INTERVAL_DOT_SIZE = 9
const RANGE_BRACKET_HEIGHT = 8

const isSelected = $derived(isTopCard)

// Labels are opaque paper slips. In a compressed stack, lower lanes sit on top so
// each higher label still shows its first line (the title) above the one below it.
const restingZIndex = $derived(
	Math.max(EVENT_Z_INDEX_BASE, EVENT_Z_INDEX_MAX_DEFAULT - layout.lane),
)

const zIndex = $derived(
	isTopCard
		? EVENT_Z_INDEX_SELECTED
		: isHovered
			? EVENT_Z_INDEX_HOVERED
			: restingZIndex,
)

const shape: EventShape = $derived(
	layout.tier === "point"
		? "point"
		: layout.card.width > EVENT_CARD_WIDTH
			? "interval"
			: "range",
)

const label = $derived(layout.event.name[$currentLocale])
const description = $derived(layout.event.description[$currentLocale])

const halfUncertainty = $derived((layout.event.dateUncertainty ?? 0) / 2)
// Labels stay short; the ± margin is shown on the axis and in the notice
const labelDate = $derived(formatDate(layout.event.date, $currentLocale))
const dateLine = $derived(
	halfUncertainty > 0
		? `${formatDate(layout.event.date, $currentLocale)} · ± ${formatDate(halfUncertainty, $currentLocale, false)}`
		: formatDate(layout.event.date, $currentLocale),
)

const markerX = $derived(layout.dateMarkerX)
const markerVisible = $derived(markerX >= 0 && markerX <= viewportWidth)

// Leader from the top of the marker up to the label (point / range)
const leaderBottom = $derived(AXIS + MARKER_SIZE / 2)
const leaderHeight = $derived(Math.max(0, layout.bottom - leaderBottom))

// Label text follows the leader: left-aligned when the leader is near the label's left edge, etc.
const labelAlign = $derived.by(() => {
	const ratio = (markerX - layout.card.x) / Math.max(1, layout.card.width)
	if (ratio < 0.3) return "text-left"
	if (ratio > 0.7) return "text-right"
	return "text-center"
})

// An interval cut by the viewport edge keeps an open (dashed) side
const clippedLeft = $derived(layout.anchor.x <= 0.5)
const clippedRight = $derived(
	layout.anchor.x + layout.anchor.width >= viewportWidth - 0.5,
)

const detailParts = $derived.by((): DetailContentParts | null => {
	if (!description) {
		return null
	}

	return {
		title: label,
		subtitle: dateLine,
		description,
	}
})

const detailPopoverLayout = $derived.by(() => {
	if (!isSelected || !detailParts || zoneHeight <= 0) {
		return null
	}

	const popoverWidth = getDetailPopoverWidth(viewportWidth)
	const estimatedHeight = estimateDetailPopoverHeight(
		detailParts.title,
		detailParts.subtitle,
		detailParts.description,
		popoverWidth,
	)

	return getBottomAnchoredDetailPopoverLayout({
		anchorX: layout.card.x + layout.card.width / 2,
		anchorTopFromBottom: layout.bottom + EVENT_CARD_HEIGHT,
		anchorBottomFromBottom: layout.bottom,
		zoneHeight,
		popoverWidth,
		viewportWidth,
		estimatedPopoverHeight: estimatedHeight,
	})
})

const descriptionMaxHeight = DETAIL_POPOVER_MAX_SCROLL_HEIGHT

function select() {
	onCardClick(layout.event.id)
}

// Pointer clicks go through bindPointerClick (ignores drags); this only handles
// keyboard activation, whose synthetic click has detail === 0.
function handleKeyboardClick(e: MouseEvent) {
	if (e.detail === 0) {
		select()
	}
}

function handlePointerEnter() {
	onCardHover(layout.event.id)
}

function handlePointerLeave() {
	onCardHover(null)
}
</script>

{#if shape === "range"}
	<!-- Uncertainty bracket on the axis -->
	<div
		class="event-hatch absolute pointer-events-none border-x-[1.5px] {isSelected
			? 'border-accent'
			: 'border-foreground'}"
		style="left: {layout.anchor.x}px; width: {layout.anchor.width}px; bottom: {AXIS -
			RANGE_BRACKET_HEIGHT / 2}px; height: {RANGE_BRACKET_HEIGHT}px; z-index: {zIndex};"
		aria-hidden="true"
	></div>
{/if}

{#if shape === "interval"}
	{#if layout.bottom > AXIS}
		<!-- Stacked interval: leader down to the axis -->
		<div
			class="absolute w-px pointer-events-none {isSelected ? 'bg-accent' : 'bg-foreground'}"
			style="left: {layout.anchor.centerX}px; bottom: {AXIS}px; height: {layout.bottom -
				AXIS}px; z-index: {zIndex};"
			aria-hidden="true"
		></div>
	{/if}

	<button
		type="button"
		data-event-card
		class="event-hatch-surface absolute flex flex-col justify-start overflow-hidden px-2.5 py-1.5 text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent {isSelected
			? 'border-2 border-b-0 border-accent'
			: 'border border-b-0 border-foreground'}"
		class:border-l-dashed={clippedLeft}
		class:border-r-dashed={clippedRight}
		style="left: {layout.card.x}px; width: {layout.card.width}px; bottom: {layout.bottom}px; height: {EVENT_CARD_HEIGHT}px; z-index: {zIndex};"
		aria-label={label}
		aria-pressed={isSelected}
		use:bindPointerClick={select}
		onclick={handleKeyboardClick}
		onpointerenter={handlePointerEnter}
		onpointerleave={handlePointerLeave}
	>
		<span class="font-serif text-[14px] leading-[1.2] text-foreground whitespace-nowrap overflow-hidden text-ellipsis {isHovered &&
		!isSelected
			? 'underline underline-offset-2'
			: ''}"
		>
			<span class="font-semibold text-accent">{number}.</span>
			{label}
		</span>
		<span class="mt-0.5 text-[10px] tracking-[0.06em] uppercase text-muted whitespace-nowrap overflow-hidden text-ellipsis">
			{labelDate}
		</span>
	</button>

	{#if markerVisible}
		<div
			class="absolute rounded-full pointer-events-none {isSelected ? 'bg-accent' : 'bg-foreground'}"
			style="left: {markerX - INTERVAL_DOT_SIZE / 2}px; bottom: {AXIS -
				INTERVAL_DOT_SIZE / 2}px; width: {INTERVAL_DOT_SIZE}px; height: {INTERVAL_DOT_SIZE}px; z-index: {zIndex};"
			aria-hidden="true"
		></div>
	{/if}
{:else}
	<!-- Leader line -->
	<div
		class="absolute w-px pointer-events-none {isSelected ? 'bg-accent' : 'bg-foreground'}"
		style="left: {markerX}px; bottom: {leaderBottom}px; height: {leaderHeight}px; z-index: {zIndex};"
		aria-hidden="true"
	></div>

	<!-- Label -->
	<button
		type="button"
		data-event-card
		class="absolute flex flex-col justify-start px-1.5 pt-0.5 bg-background border-t border-tick cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent {labelAlign}"
		style="left: {layout.card.x}px; width: {layout.card.width}px; bottom: {layout.bottom}px; height: {EVENT_CARD_HEIGHT}px; z-index: {zIndex};"
		aria-label={label}
		aria-pressed={isSelected}
		use:bindPointerClick={select}
		onclick={handleKeyboardClick}
		onpointerenter={handlePointerEnter}
		onpointerleave={handlePointerLeave}
	>
		<span
			class="font-serif text-[15px] leading-[1.2] text-foreground line-clamp-2 {isHovered &&
			!isSelected
				? 'underline underline-offset-2'
				: ''}"
		>
			<span class="font-semibold text-accent">{number}.</span>
			{label}
		</span>
		<span class="block mt-0.5 text-[11px] leading-[1.3] tracking-[0.06em] uppercase text-muted whitespace-nowrap overflow-hidden text-ellipsis">
			{labelDate}
		</span>
	</button>

	<!-- Numbered marker on the axis -->
	<div
		data-event-card
		class="absolute flex items-center justify-center rounded-full border-[1.5px] font-serif text-[11px] font-semibold cursor-pointer box-border {isSelected
			? 'bg-accent border-accent text-background'
			: 'bg-background border-foreground text-foreground'}"
		style="left: {markerX - MARKER_SIZE / 2}px; bottom: {AXIS -
			MARKER_SIZE / 2}px; width: {MARKER_SIZE}px; height: {MARKER_SIZE}px; z-index: {zIndex};"
		aria-hidden="true"
		use:bindPointerClick={select}
		onpointerenter={handlePointerEnter}
		onpointerleave={handlePointerLeave}
	>
		{number}
	</div>
{/if}

{#if detailPopoverLayout && detailParts}
	<DetailPopover
		parts={detailParts}
		layout={detailPopoverLayout}
		{zIndex}
		ariaLabel={label}
		dataEventCard
		onCardClick={select}
		onPointerEnter={handlePointerEnter}
		onPointerLeave={handlePointerLeave}
		{descriptionMaxHeight}
	/>
{/if}

<style>
	.event-hatch {
		background: repeating-linear-gradient(
			135deg,
			var(--theme-foreground) 0 1px,
			transparent 1px 4px
		);
	}

	.event-hatch-surface {
		background:
			repeating-linear-gradient(
				135deg,
				color-mix(in srgb, var(--theme-foreground) 10%, transparent) 0 1px,
				transparent 1px 5px
			),
			var(--theme-surface-raised);
	}

	.border-l-dashed {
		border-left-style: dashed;
	}

	.border-r-dashed {
		border-right-style: dashed;
	}
</style>
