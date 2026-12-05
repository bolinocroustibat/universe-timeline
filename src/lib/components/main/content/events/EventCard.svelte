<script lang="ts">
import {
	EVENT_CARD_HOVER_LIFT_PX,
	EVENT_CARD_MIN_BOTTOM_OFFSET_PX,
	EVENT_HILL_HEIGHT_PX,
} from "#lib/constants/index.js"
import { currentLocale } from "#lib/stores/localeStore.js"
import { DETAIL_POPOVER_Z_INDEX } from "#lib/utils/detailPopoverLayout.js"
import { getExpandedEventCardGeometry } from "#lib/utils/eventCardExpansion.js"
import { buildEventHillPath } from "#lib/utils/eventHill.js"
import type { EventLayout } from "#lib/utils/eventLayout.js"
import {
	EVENT_CARD_HEIGHT,
	EVENT_CARD_WIDTH,
	EVENT_Z_INDEX_BASE,
	EVENT_Z_INDEX_HOVERED,
	EVENT_Z_INDEX_MAX_DEFAULT,
	EVENT_Z_INDEX_SELECTED,
} from "#lib/utils/eventLayout.js"
import { getEventBounds, getEventDateRange } from "#lib/utils/eventSpan.js"
import { formatDate } from "#lib/utils/formatters.js"
import { bindPointerClick } from "#lib/utils/pointerClickOrDrag.js"

/**
 * Atlas "lavis" event: a card washed with the event's ink, linked to the time axis:
 * - point (no visible margin, or under EVENT_HILL_MIN_WIDTH_PX): a single ink line
 *   from the card down to the date
 * - range or interval: a hill on the axis, as wide as the margin, hatched in the
 *   event's ink. Uncertain bounds are rounded slopes, fixed bounds vertical walls, and
 *   the part the event surely covers a flat top. The card hangs on a line down to the
 *   top of its hill, or rests on it (interval at the bottom of a group,
 *   `layout.resting`). A lone interval sits right on the axis (`layout.grounded`).
 *
 * Hovering (or selecting) lifts the card and stretches its talon by the same amount,
 * so the two never come apart. Selecting unfolds the card in place: its bottom edge
 * stays on the talon, title and date stay in the footer, and the description opens
 * above a dotted fold line, keeping the event's ink.
 *
 * Each ink has its own hatch angle, so overlapping margins cross-hatch instead of
 * hiding one another.
 */
type EventShape = "point" | "range" | "interval"

interface Props {
	layout: EventLayout
	/** Index of the event's ink (`--ink-N` in app.css) */
	ink: number
	/** Room above the events zone floor for an unfolded card (up to the top of the zones) */
	roomHeight: number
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
	roomHeight,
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
const label = $derived(layout.event.name[$currentLocale])
const description = $derived(layout.event.description[$currentLocale])
const inkColor = $derived(`var(--ink-${ink})`)
const hatchAngle = $derived(HATCH_ANGLES_DEG[ink % HATCH_ANGLES_DEG.length])

// Card and talon share this lift: the card rises, the talon stretches by as much
const lift = $derived(isHovered || isSelected ? EVENT_CARD_HOVER_LIFT_PX : 0)

// Cards overlap like a deck: lower lanes sit on top, so each card higher up still
// shows its title line above the one below.
const restingZIndex = $derived(
	Math.max(EVENT_Z_INDEX_BASE, EVENT_Z_INDEX_MAX_DEFAULT - layout.lane),
)
// An unfolded card is read like a notice: above the pan arrows (z-index 1001) too
const zIndex = $derived(
	isSelected && description
		? DETAIL_POPOVER_Z_INDEX
		: isSelected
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
	layout.tier === "point" || (!layout.hill && !layout.grounded)
		? "point"
		: layout.anchor.width >= EVENT_CARD_WIDTH
			? "interval"
			: "range",
)

const bounds = $derived(getEventBounds(layout.event))
const lasts = $derived(layout.event.endDate != null)
const halfUncertainty = $derived((layout.event.dateUncertainty ?? 0) / 2)
const marginText = $derived(
	!lasts && halfUncertainty > 0
		? ` ± ${formatDate(halfUncertainty, $currentLocale, false)}`
		: "",
)
const cardDate = $derived.by(() => {
	// A lasting event: start – end, "≈" marking an uncertain bound
	if (lasts) {
		const start = formatDate(layout.event.date, $currentLocale)
		const end = formatDate(layout.event.endDate as number, $currentLocale)
		return `${bounds.startFixed ? "" : "≈ "}${start} – ${bounds.endFixed ? "" : "≈ "}${end}`
	}
	if (shape !== "interval") {
		return formatDate(layout.event.date, $currentLocale)
	}
	const range = getEventDateRange(layout.event)
	return `${formatDate(Math.round(range.start), $currentLocale)} – ${formatDate(Math.round(range.end), $currentLocale)}`
})

const markerX = $derived(layout.dateMarkerX)
const talonHeight = $derived(Math.max(0, layout.bottom - AXIS))

// Hill, drawn only over the visible part of its extent (it can be far wider than
// the screen); its path stays in the hill's own coordinates, shifted into view.
const HILL_VIEW_MARGIN = 40
const hillView = $derived.by(() => {
	const hill = layout.hill
	if (!hill || layout.grounded) return null
	const left = Math.max(hill.x0, -HILL_VIEW_MARGIN)
	const right = Math.min(hill.x1, viewportWidth + HILL_VIEW_MARGIN)
	if (right <= left) return null
	return {
		left,
		width: right - left,
		offsetX: hill.x0 - left,
		path: buildEventHillPath({
			width: hill.x1 - hill.x0,
			height: EVENT_HILL_HEIGHT_PX,
			coreLeft: hill.coreX0 - hill.x0,
			coreRight: hill.coreX1 - hill.x0,
			startFixed: hill.startFixed,
			endFixed: hill.endFixed,
		}),
	}
})
const hatchId = $derived(`event-hatch-${layout.event.id}`)
// Line from the card down to the top of its hill (0 when resting on it)
const hangHeight = $derived(
	Math.max(0, layout.bottom - AXIS - EVENT_HILL_HEIGHT_PX),
)

// Unfolded card: grows upwards from its bottom edge, which stays on the talon
const expanded = $derived(isSelected && !!description && roomHeight > 0)
const expandedGeometry = $derived(
	expanded
		? getExpandedEventCardGeometry({
				cardX: layout.card.x,
				cardWidth: layout.card.width,
				isInterval: shape === "interval",
				bottom: layout.bottom,
				roomHeight,
				viewportWidth,
				title: label,
				description,
			})
		: null,
)
const cardX = $derived(expandedGeometry?.x ?? layout.card.x)
const cardWidth = $derived(expandedGeometry?.width ?? layout.card.width)
const cardHeight = $derived(expandedGeometry?.height ?? EVENT_CARD_HEIGHT)

/** Duration of the unfold/fold animation (ms); matches the `.is-folding` transition. */
const FOLD_ANIMATION_MS = 220

// Position and size only animate while the card unfolds or folds. Panning and
// zooming move the card every frame: animating then would make it lag behind its
// talon, which follows instantly.
let folding = $state(false)
let wasExpanded = false
$effect(() => {
	if (expanded === wasExpanded) return
	wasExpanded = expanded
	folding = true
	const timer = setTimeout(() => {
		folding = false
	}, FOLD_ANIMATION_MS + 40)
	return () => clearTimeout(timer)
})

// Card text follows the talon: left-aligned when it hangs near the card's left edge, etc.
const cardAlign = $derived.by(() => {
	if (expanded || shape === "interval") return "text-left"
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

<!-- Talon: its height includes the card's lift, so it stretches as the card rises -->
{#if hillView}
	<svg
		class="absolute pointer-events-none overflow-visible transition-opacity duration-200"
		style="left: {hillView.left}px; bottom: {AXIS}px; width: {hillView.width}px; height: {EVENT_HILL_HEIGHT_PX}px; z-index: {talonZIndex}; opacity: {isDimmed
			? 0.3
			: 1};"
		viewBox="0 0 {hillView.width} {EVENT_HILL_HEIGHT_PX}"
		aria-hidden="true"
	>
		<defs>
			<pattern
				id={hatchId}
				width="5"
				height="5"
				patternUnits="userSpaceOnUse"
				patternTransform="rotate({hatchAngle})"
			>
				<rect width="1.2" height="5" style="fill: {inkColor}"></rect>
			</pattern>
		</defs>
		<g transform="translate({hillView.offsetX} 0)">
			<path
				d={hillView.path}
				style="fill: color-mix(in srgb, {inkColor} 22%, transparent)"
			></path>
			<path
				d={hillView.path}
				fill="url(#{hatchId})"
				style="stroke: {inkColor}; stroke-width: {isSelected ? 2 : 1.3}px; stroke-linejoin: round"
			></path>
		</g>
	</svg>
	<div
		class="event-talon-line absolute pointer-events-none"
		style="--lift: {lift}px; left: {markerX - POINT_TALON_WIDTH / 2}px; width: {POINT_TALON_WIDTH}px; bottom: {AXIS +
			EVENT_HILL_HEIGHT_PX}px; height: calc({hangHeight}px + var(--lift)); background: {inkColor}; z-index: {talonZIndex}; opacity: {isDimmed
			? 0.3
			: 1};"
		aria-hidden="true"
	></div>
{:else if shape === "point"}
	<div
		class="event-talon-line absolute pointer-events-none"
		style="--lift: {lift}px; left: {markerX - POINT_TALON_WIDTH / 2}px; width: {POINT_TALON_WIDTH}px; bottom: {AXIS}px; height: calc({talonHeight}px + var(--lift)); background: {inkColor}; z-index: {talonZIndex}; opacity: {isDimmed
			? 0.3
			: 1};"
		aria-hidden="true"
	></div>
{:else}
	<div
		class="event-talon absolute pointer-events-none box-border"
		class:border-l-dashed={clippedLeft}
		class:border-r-dashed={clippedRight}
		style="--ink: {inkColor}; --hatch-angle: {hatchAngle}deg; --lift: {lift}px; --talon-edge: {isSelected
			? 3
			: 2.5}px; left: {layout.anchor.x}px; width: {layout.anchor.width}px; bottom: {AXIS}px; height: calc({talonHeight}px + var(--lift)); z-index: {talonZIndex}; opacity: {isDimmed
			? 0.3
			: 1};"
		aria-hidden="true"
	></div>
{/if}

<!-- Card: an optional description above a footer (title + date), which is the clickable part -->
<div
	data-event-card
	role="group"
	aria-label={label}
	class="event-card absolute flex flex-col justify-end overflow-hidden"
	class:is-lifted={lift > 0}
	class:is-selected={isSelected}
	class:is-folding={folding}
	class:border-l-dashed={shape === "interval" && clippedLeft && !expanded}
	class:border-r-dashed={shape === "interval" && clippedRight && !expanded}
	style="--ink: {inkColor}; --lift: {lift}px; left: {cardX}px; width: {cardWidth}px; bottom: {layout.bottom}px; height: {cardHeight}px; z-index: {zIndex}; filter: {cardFilter};"
	onpointerenter={handlePointerEnter}
	onpointerleave={handlePointerLeave}
>
	{#if expanded}
		<div
			data-scrollable
			class="min-h-0 flex-1 overflow-y-auto px-3 pt-3 pb-2 text-[12.5px] leading-relaxed text-foreground/90"
		>
			{description}
		</div>
	{/if}

	<button
		type="button"
		class="event-card-footer w-full shrink-0 pl-3 pr-2.5 py-1.5 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-foreground {cardAlign}"
		class:is-folded-open={expanded}
		aria-expanded={isSelected}
		use:bindPointerClick={select}
		onclick={handleKeyboardClick}
	>
		<span
			class="block font-serif text-[14px] leading-[1.25] text-foreground {expanded
				? 'line-clamp-2'
				: 'whitespace-nowrap overflow-hidden text-ellipsis'}"
		>
			{label}
		</span>
		<span class="block mt-0.5 font-serif whitespace-nowrap overflow-hidden text-ellipsis">
			<span class="text-[13px] font-semibold" style="color: {inkColor}">{cardDate}</span>
			{#if shape !== "interval" && marginText}
				<span class="text-[12px] italic text-muted">{marginText}</span>
			{/if}
		</span>
	</button>
</div>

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

	/* Same timing as the card's lift, so the talon's top follows the card's bottom */
	.event-talon,
	.event-talon-line {
		transition:
			height 0.18s ease,
			opacity 0.2s ease;
	}

	/* Paper card washed with its ink, floating on a soft shadow */
	.event-card {
		background: color-mix(in srgb, var(--ink) 16%, var(--theme-surface-raised));
		border: 1px solid var(--ink);
		box-shadow: var(--theme-card-shadow);
		transform: translateY(calc(-1 * var(--lift)));
		transition:
			transform 0.18s ease,
			box-shadow 0.18s ease;
	}

	.event-card.is-folding {
		transition:
			transform 0.18s ease,
			box-shadow 0.18s ease,
			left 0.22s ease,
			width 0.22s ease,
			height 0.22s ease;
	}

	.event-card.is-lifted {
		box-shadow: var(--theme-card-shadow-raised);
	}

	.event-card.is-selected {
		border-width: 2px;
	}

	/* The fold: a dotted ink line where the folded card used to end */
	.event-card-footer.is-folded-open {
		border-top: 1px dashed color-mix(in srgb, var(--ink) 60%, transparent);
	}

	@media (prefers-reduced-motion: reduce) {
		.event-card,
		.event-card.is-folding,
		.event-talon,
		.event-talon-line {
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
