<script lang="ts">
import DetailPopover from "#lib/components/main/content/DetailPopover.svelte"
import { EVENT_CARD_MIN_BOTTOM_OFFSET_PX } from "#lib/constants/index.js"
import { currentLocale } from "#lib/stores/localeStore.js"
import type { DetailContentParts } from "#lib/utils/detailContentFit.js"
import {
	DETAIL_POPOVER_GAP,
	DETAIL_POPOVER_MAX_SCROLL_HEIGHT,
	DETAIL_POPOVER_Z_INDEX,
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
import { getEventDateRange } from "#lib/utils/eventSpan.js"
import { formatDate } from "#lib/utils/formatters.js"
import { bindPointerClick } from "#lib/utils/pointerClickOrDrag.js"

/**
 * Atlas "lavis" event: a card washed with the event's ink, hanging on a talon that
 * reaches the time axis over the event's whole extent:
 * - point (no visible uncertainty): the talon is a single ink line on the date
 * - range (uncertainty narrower than the card): a hatched column as wide as the margin
 * - interval (uncertainty at least as wide as the card): the same column, carrying a
 *   card as wide. A lone interval (overlapping nothing) needs no talon: its card sits
 *   right on the axis (`layout.grounded`).
 *
 * Each ink has its own hatch angle, so overlapping margins cross-hatch instead of
 * hiding one another.
 */
type EventShape = "point" | "range" | "interval"

interface Props {
	layout: EventLayout
	/** Index of the event's ink (`--ink-N` in app.css) */
	ink: number
	zoneHeight: number
	viewportWidth: number
	isTopCard: boolean
	isHovered: boolean
	/** Another event is selected: fade this one back */
	isDimmed: boolean
	onCardClick: (eventId: number) => void
	onCardHover: (eventId: number | null) => void
}

let {
	layout,
	ink,
	zoneHeight,
	viewportWidth,
	isTopCard,
	isHovered,
	isDimmed,
	onCardClick,
	onCardHover,
}: Props = $props()

const AXIS = EVENT_CARD_MIN_BOTTOM_OFFSET_PX
/** Hatch angle per ink, so two overlapping margins never hatch the same way. */
const HATCH_ANGLES_DEG = [45, -45, 15, 90, -15, 0]
const POINT_TALON_WIDTH = 2.5

const isSelected = $derived(isTopCard)
const inkColor = $derived(`var(--ink-${ink})`)
const hatchAngle = $derived(HATCH_ANGLES_DEG[ink % HATCH_ANGLES_DEG.length])

// Cards overlap like a deck: lower lanes sit on top, so each card higher up still
// shows its title line above the one below.
const restingZIndex = $derived(
	Math.max(EVENT_Z_INDEX_BASE, EVENT_Z_INDEX_MAX_DEFAULT - layout.lane),
)
const zIndex = $derived(
	isSelected
		? EVENT_Z_INDEX_SELECTED
		: isHovered
			? EVENT_Z_INDEX_HOVERED
			: restingZIndex,
)
// Talons stay behind every resting card; a hovered/selected one comes to the front
// with its card, so you can follow it down to the axis.
const talonZIndex = $derived(
	isSelected || isHovered ? zIndex : EVENT_Z_INDEX_BASE - 100,
)

// Aerial perspective: cards further back in the pile get slightly darker paper.
// While another event is selected, cards fade back but stay opaque, so the pile
// below never shows through.
const cardFilter = $derived(
	isDimmed
		? "var(--theme-dim-filter)"
		: isSelected || isHovered
			? "none"
			: `brightness(${(1 - Math.min(layout.lane, 12) * 0.012).toFixed(3)})`,
)

const shape: EventShape = $derived(
	layout.tier === "point"
		? "point"
		: layout.anchor.width >= EVENT_CARD_WIDTH
			? "interval"
			: "range",
)

const label = $derived(layout.event.name[$currentLocale])
const description = $derived(layout.event.description[$currentLocale])

const halfUncertainty = $derived((layout.event.dateUncertainty ?? 0) / 2)
const marginText = $derived(
	halfUncertainty > 0
		? ` ± ${formatDate(halfUncertainty, $currentLocale, false)}`
		: "",
)
const cardDate = $derived.by(() => {
	if (shape !== "interval") {
		return formatDate(layout.event.date, $currentLocale)
	}
	const range = getEventDateRange(layout.event)
	return `${formatDate(Math.round(range.start), $currentLocale)} – ${formatDate(Math.round(range.end), $currentLocale)}`
})
const noticeDate = $derived(
	`${formatDate(layout.event.date, $currentLocale)}${marginText ? ` ·${marginText}` : ""}`,
)

const markerX = $derived(layout.dateMarkerX)
const talonHeight = $derived(Math.max(0, layout.bottom - AXIS))

// Card text follows the talon: left-aligned when it hangs near the card's left edge, etc.
const cardAlign = $derived.by(() => {
	if (shape === "interval") return "text-left"
	const ratio = (markerX - layout.card.x) / Math.max(1, layout.card.width)
	if (ratio < 0.3) return "text-left"
	if (ratio > 0.7) return "text-right"
	return "text-center"
})

// A margin cut by the viewport edge keeps an open (dashed) side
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
		subtitle: noticeDate,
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

/** Smallest description height worth showing before it scrolls (px). */
const MIN_DESCRIPTION_HEIGHT = 48

// Fit the notice in the room left on its side: the description scrolls if needed
const descriptionMaxHeight = $derived.by(() => {
	if (!detailPopoverLayout || !detailParts)
		return DETAIL_POPOVER_MAX_SCROLL_HEIGHT
	const available = detailPopoverLayout.availableHeight
	if (available === undefined) return DETAIL_POPOVER_MAX_SCROLL_HEIGHT
	const chrome =
		estimateDetailPopoverHeight(
			detailParts.title,
			detailParts.subtitle,
			"",
			detailPopoverLayout.popoverWidth,
		) + DETAIL_POPOVER_GAP
	return Math.max(
		MIN_DESCRIPTION_HEIGHT,
		Math.min(DETAIL_POPOVER_MAX_SCROLL_HEIGHT, available - chrome),
	)
})

function select(): void {
	onCardClick(layout.event.id)
}

// Pointer clicks go through bindPointerClick (ignores drags); this only handles
// keyboard activation, whose synthetic click has detail === 0.
function handleKeyboardClick(e: MouseEvent): void {
	if (e.detail === 0) {
		select()
	}
}

function handlePointerEnter(): void {
	onCardHover(layout.event.id)
}

function handlePointerLeave(): void {
	onCardHover(null)
}
</script>

<!-- Talon -->
{#if shape === "point"}
	<div
		class="absolute pointer-events-none transition-opacity duration-200"
		style="left: {markerX - POINT_TALON_WIDTH / 2}px; width: {POINT_TALON_WIDTH}px; bottom: {AXIS}px; height: {talonHeight}px; background: {inkColor}; z-index: {talonZIndex}; opacity: {isDimmed
			? 0.3
			: 1};"
		aria-hidden="true"
	></div>
{:else if !layout.grounded}
	<div
		class="event-talon absolute pointer-events-none box-border transition-opacity duration-200"
		class:border-l-dashed={clippedLeft}
		class:border-r-dashed={clippedRight}
		style="--ink: {inkColor}; --hatch-angle: {hatchAngle}deg; --talon-edge: {isSelected
			? 3
			: 2.5}px; left: {layout.anchor.x}px; width: {layout.anchor.width}px; bottom: {AXIS}px; height: {talonHeight}px; z-index: {talonZIndex}; opacity: {isDimmed
			? 0.3
			: 1};"
		aria-hidden="true"
	></div>
{/if}

<!-- Card -->
<button
	type="button"
	data-event-card
	class="event-card absolute flex flex-col justify-start overflow-hidden pl-3 pr-2.5 py-1.5 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-foreground {cardAlign}"
	class:is-hovered={isHovered && !isSelected}
	class:is-selected={isSelected}
	class:border-l-dashed={shape === "interval" && clippedLeft}
	class:border-r-dashed={shape === "interval" && clippedRight}
	style="--ink: {inkColor}; left: {layout.card.x}px; width: {layout.card.width}px; bottom: {layout.bottom}px; height: {EVENT_CARD_HEIGHT}px; z-index: {zIndex}; filter: {cardFilter};"
	aria-label={label}
	aria-pressed={isSelected}
	use:bindPointerClick={select}
	onclick={handleKeyboardClick}
	onpointerenter={handlePointerEnter}
	onpointerleave={handlePointerLeave}
>
	<span class="block font-serif text-[14px] leading-[1.25] text-foreground whitespace-nowrap overflow-hidden text-ellipsis">
		{label}
	</span>
	<span class="block mt-0.5 font-serif whitespace-nowrap overflow-hidden text-ellipsis">
		<span class="text-[13px] font-semibold" style="color: {inkColor}">{cardDate}</span>
		{#if shape !== "interval" && marginText}
			<span class="text-[12px] italic text-muted">{marginText}</span>
		{/if}
	</span>
</button>

{#if detailPopoverLayout && detailParts}
	<DetailPopover
		parts={detailParts}
		layout={detailPopoverLayout}
		zIndex={DETAIL_POPOVER_Z_INDEX}
		ariaLabel={label}
		dataEventCard
		onPointerEnter={handlePointerEnter}
		onPointerLeave={handlePointerLeave}
		{descriptionMaxHeight}
	/>
{/if}

<style>
	/* Ink wash + ink hatching at this ink's own angle; transparent between the
	   hatch lines, so overlapping margins cross-hatch and their washes add up. */
	.event-talon {
		background:
			repeating-linear-gradient(
				var(--hatch-angle),
				var(--ink) 0 1.2px,
				transparent 1.2px 5px
			),
			color-mix(in srgb, var(--ink) 22%, transparent);
		border-left: var(--talon-edge) solid var(--ink);
		border-right: var(--talon-edge) solid var(--ink);
	}

	/* Paper card washed with its ink, floating on a soft shadow */
	.event-card {
		background: color-mix(in srgb, var(--ink) 16%, var(--theme-surface-raised));
		border: 1px solid var(--ink);
		box-shadow: var(--theme-card-shadow);
		transition:
			transform 0.18s ease,
			box-shadow 0.18s ease,
			opacity 0.2s ease;
	}

	.event-card.is-hovered {
		transform: translateY(-4px);
		box-shadow: var(--theme-card-shadow-raised);
	}

	.event-card.is-selected {
		border-width: 2px;
		transform: translateY(-6px) scale(1.03);
		box-shadow: var(--theme-card-shadow-raised);
	}

	@media (prefers-reduced-motion: reduce) {
		.event-card {
			transition: none;
		}
	}

	.border-l-dashed {
		border-left-style: dashed;
	}

	.border-r-dashed {
		border-right-style: dashed;
	}
</style>
