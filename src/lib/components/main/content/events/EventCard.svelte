<script lang="ts">
import type { TransitionConfig } from "svelte/transition"
import CardImageViewer from "#lib/components/main/content/events/CardImageViewer.svelte"
import SourcesNote from "#lib/components/main/content/SourcesNote.svelte"
import {
	EVENT_CARD_BORDER_PX,
	EVENT_CARD_HEIGHT,
	EVENT_CARD_HOVER_LIFT_PX,
	EVENT_CARD_IMAGE_GAP_PX,
	EVENT_HATCH_ANGLES_DEG,
	EVENT_HILL_HEIGHT_PX,
	EVENT_TALON_HIT_WIDTH_PX,
	EVENT_TALON_WIDTH_PX,
	STAGE_AXIS_PX,
} from "#lib/constants/index.js"
import { currentLocale } from "#lib/stores/localeStore.js"
import type { Event } from "#lib/types/index.js"
import {
	getCardImageBox,
	getCardImageUrls,
	getDuotoneFilterId,
} from "#lib/utils/cardImage.js"
import type { ExpandedEventCardGeometry } from "#lib/utils/eventCardExpansion.js"
import { getEventCardLayers } from "#lib/utils/eventCardLayers.js"
import type { EventLayout } from "#lib/utils/eventLayout.js"
import { getEventBounds, isLastingEvent } from "#lib/utils/eventSpan.js"
import {
	getCardTextAlign,
	getClippedSides,
	getHillHitZIndex,
	getTalonHeights,
	getVisibleHill,
	type VisibleHill,
} from "#lib/utils/eventTalon.js"
import {
	bindDismissClick,
	bindPointerClick,
} from "#lib/utils/pointerClickOrDrag.js"
import {
	formatDate,
	formatDateRange,
	formatUncertaintyMargin,
} from "#lib/utils/yearFormat.js"

/**
 * Atlas "lavis" event: a card washed with the event's ink, linked to the time axis:
 * - point (no visible margin, or under EVENT_HILL_MIN_WIDTH_PX): a single ink line
 *   from the card down to the date
 * - range or interval: a hill on the axis, as wide as the margin, hatched in the
 *   event's ink. Uncertain bounds are rounded slopes, fixed bounds vertical walls, and
 *   the part the event surely covers a flat top. The card hangs on a line down to the
 *   top of its hill.
 *
 * Hovering (or selecting) lifts the card and stretches its talon by the same amount,
 * so the two never come apart. Selecting unfolds the card in place: its bottom edge
 * stays on the talon, title and date stay in the footer, and the description opens
 * above a dotted fold line, keeping the event's ink.
 *
 * Each ink has its own hatch angle, so overlapping margins cross-hatch instead of
 * hiding one another.
 */

interface Props {
	layout: EventLayout
	/** Index of the event's ink (`--ink-N` in app.css) */
	ink: number
	/** Index of the event's hatch pattern (angle), so neighbours cross-hatch */
	hatch: number
	/** The card unfolded in place (selected, with a description); null when folded */
	expandedGeometry: ExpandedEventCardGeometry | null
	viewportWidth: number
	isSelected: boolean
	isHovered: boolean
	/** Another event is selected: fade this one back */
	isDimmed: boolean
	onCardClick: (eventId: number) => void
	onCardHover: (eventId: number | null) => void
	/** Fade the card's elements in and out as the event comes and goes */
	fadeIn: (node: Element, event: Event) => TransitionConfig
	fadeOut: (node: Element, event: Event) => TransitionConfig
}

let {
	layout,
	ink,
	hatch,
	expandedGeometry,
	viewportWidth,
	isSelected,
	isHovered,
	isDimmed,
	onCardClick,
	onCardHover,
	fadeIn,
	fadeOut,
}: Props = $props()

const label = $derived(layout.event.name[$currentLocale])
const description = $derived(layout.event.description[$currentLocale])
const sources = $derived(layout.event.sources ?? [])
const image = $derived(layout.event.image)
// While another event is open, this one fades back: its ink is mixed with the paper,
// and the faded ink is used everywhere (card, date, talon, hill), so they still match
const inkColor = $derived(
	isDimmed
		? `color-mix(in oklab, var(--ink-${ink}) var(--theme-faded-ink), var(--theme-background))`
		: `var(--ink-${ink})`,
)
const hatchAngle = $derived(
	EVENT_HATCH_ANGLES_DEG[hatch % EVENT_HATCH_ANGLES_DEG.length],
)

// Card and talon share this lift: the card rises, the talon stretches by as much
const lift = $derived(isHovered || isSelected ? EVENT_CARD_HOVER_LIFT_PX : 0)

const layers = $derived(
	getEventCardLayers({
		isSelected,
		isHovered,
		isDimmed,
		hasDescription: !!description,
		lane: layout.lane,
	}),
)

const shape = $derived(layout.shape)

const bounds = $derived(getEventBounds(layout.event))
// The date's own margin, or else its age's (the Big Bang's, shown but not drawn)
const halfUncertainty = $derived(
	isLastingEvent(layout.event)
		? 0
		: (layout.event.dateUncertainty || layout.event.ageUncertainty || 0) / 2,
)
const marginText = $derived(
	halfUncertainty > 0
		? ` ± ${formatUncertaintyMargin(halfUncertainty, $currentLocale)}`
		: "",
)
const cardDate = $derived.by(() => {
	const event = layout.event
	// A lasting event: start – end, "≈" marking an uncertain bound
	if (isLastingEvent(event)) {
		return formatDateRange({
			start: event.startDate,
			end: event.endDate,
			startApprox: !bounds.startFixed,
			endApprox: !bounds.endFixed,
			locale: $currentLocale,
		})
	}
	// A single date, even when its card stretches over its margin: date ± margin
	return formatDate(event.date, $currentLocale)
})

// Unfolded card: the description opens above the title, or below it when there isn't
// room above (see unfoldEventCard, which also pushes the cards it would cover); the
// title stays in place
const expanded = $derived(expandedGeometry !== null)
const cardX = $derived(expandedGeometry?.x ?? layout.card.x)
const cardWidth = $derived(expandedGeometry?.width ?? layout.card.width)

const opensDown = $derived(expandedGeometry?.direction === "down")

// The image at the top of the description, across the card inside its borders
const imageBox = $derived(
	image ? getCardImageBox(image, cardWidth - 2 * EVENT_CARD_BORDER_PX) : null,
)
let viewingImage = $state(false)
$effect(() => {
	if (!expanded) viewingImage = false
})

function openImage(): void {
	viewingImage = true
}

// Pointer clicks go through bindPointerClick (ignores drags); this only handles
// keyboard activation, whose synthetic click has detail === 0.
function handleImageKeyboardClick(e: MouseEvent): void {
	if (e.detail === 0) openImage()
}

// The unfolded height is estimated from the text's length (unfoldEventCard); once
// rendered, the card shrinks to what its text and sources really take, so no blank
// space is left under them. Opening downwards, it keeps its top edge.
/** Description block's vertical padding and the unfolded card's borders (px) */
const UNFOLDED_CHROME_Y = 12 + 8 + 2 * 2
/** Description block's horizontal padding (px) */
const UNFOLDED_PADDING_X = 12 * 2
let textRect: DOMRectReadOnly | undefined = $state()
const textHeight = $derived(Math.ceil(textRect?.height ?? 0))
let footerHeight = $state(0)
const cardHeight = $derived.by(() => {
	if (!expandedGeometry) return EVENT_CARD_HEIGHT
	if (textHeight === 0) return expandedGeometry.height
	return Math.min(
		expandedGeometry.height,
		textHeight + footerHeight + UNFOLDED_CHROME_Y,
	)
})
const cardBottom = $derived(
	expandedGeometry
		? expandedGeometry.bottom +
				(opensDown ? expandedGeometry.height - cardHeight : 0)
		: layout.bottom,
)

const markerX = $derived(layout.dateMarkerX)
// The talon ends at the card's bottom edge, which moves down when it opens downwards
const talonHeights = $derived(getTalonHeights(cardBottom))
const talonHeight = $derived(talonHeights.fromAxis)

// Hill, drawn only over its visible part (it can be far wider than the screen)
const hillView = $derived(getVisibleHill(layout.hill, viewportWidth))
const hatchId = $derived(`event-hatch-${layout.event.id}`)
const hillHitZIndex = $derived(
	getHillHitZIndex(layout.hill ? layout.hill.x1 - layout.hill.x0 : 0),
)
// Line from the card down to the top of its hill
const hangHeight = $derived(talonHeights.fromHill)
// The visible talon, from its foot (the axis, or the top of the hill) up to the card
const talonHitBottom = $derived(
	hillView ? STAGE_AXIS_PX + EVENT_HILL_HEIGHT_PX : STAGE_AXIS_PX,
)
const talonHitLength = $derived(hillView ? hangHeight : talonHeight)

/** Box of a talon layer (the line, or its wider hit area), centred on the date */
function talonBoxStyle(width: number): string {
	return `--lift: ${lift}px; left: ${markerX - width / 2}px; width: ${width}px; bottom: ${talonHitBottom}px; height: calc(${talonHitLength}px + var(--lift)); z-index: ${layers.talonZIndex};`
}

/** Box of a hill layer (the drawing, or its hit area), on the axis */
function hillBoxStyle(hill: VisibleHill, zIndex: number): string {
	return `left: ${hill.left}px; bottom: ${STAGE_AXIS_PX}px; width: ${hill.width}px; height: ${EVENT_HILL_HEIGHT_PX}px; z-index: ${zIndex};`
}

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

// Card text follows the talon (see getCardTextAlign)
const cardAlign = $derived(
	`text-${getCardTextAlign({
		talonX: markerX,
		cardX: layout.card.x,
		cardWidth: layout.card.width,
		shape,
		expanded,
	})}`,
)

// A margin cut by the viewport edge keeps an open (dashed) side
const clipped = $derived(getClippedSides(layout.anchor, viewportWidth))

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
		in:fadeIn|global={layout.event}
		out:fadeOut|global={layout.event}
		class="absolute pointer-events-none overflow-visible"
		style={hillBoxStyle(hillView, layers.talonZIndex)}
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
{/if}
<!-- Hill hit area: the hatched margin selects its event too. Invisible copy of the hill,
     clickable on its exact shape and stacked by width (narrower on top), so it does not
     rise when hovered and hide the smaller margins drawn over it. -->
{#if hillView}
	<svg
		in:fadeIn|global={layout.event}
		out:fadeOut|global={layout.event}
		class="absolute pointer-events-none overflow-visible"
		style={hillBoxStyle(hillView, hillHitZIndex)}
		viewBox="0 0 {hillView.width} {EVENT_HILL_HEIGHT_PX}"
		aria-hidden="true"
	>
		<!-- Pointer-only shortcut, hidden from assistive tech: the card is the keyboard target -->
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<path
			data-event-talon
			class="cursor-pointer"
			transform="translate({hillView.offsetX} 0)"
			d={hillView.path}
			style="fill: transparent; stroke: transparent; stroke-width: 4px; pointer-events: visible"
			{@attach bindPointerClick(select)}
			onpointerenter={handlePointerEnter}
			onpointerleave={handlePointerLeave}
		></path>
	</svg>
{/if}
<!-- Talon hit area: wider than the line, clicking it selects (and unfolds) the event like
     its card. Behind cards at rest like the talon, so it only catches the visible part. -->
{#if talonHitLength > 0}
	<div
		in:fadeIn|global={layout.event}
		out:fadeOut|global={layout.event}
		data-event-talon
		class="event-talon-line absolute cursor-pointer"
		style={talonBoxStyle(EVENT_TALON_HIT_WIDTH_PX)}
		aria-hidden="true"
		{@attach bindPointerClick(select)}
		onpointerenter={handlePointerEnter}
		onpointerleave={handlePointerLeave}
	></div>
{/if}

<!-- Card: an optional description above a footer (title + date), which is the clickable part -->
<div
	in:fadeIn|global={layout.event}
	out:fadeOut|global={layout.event}
	data-event-card
	role="group"
	aria-label={label}
	class={[
		"event-card absolute flex justify-end overflow-hidden",
		opensDown ? "flex-col-reverse" : "flex-col",
		{
			"is-lifted": lift > 0,
			"is-selected": isSelected,
			"is-receded": isDimmed,
			"is-folding": folding,
			"border-l-dashed": shape === "interval" && clipped.left && !expanded,
			"border-r-dashed": shape === "interval" && clipped.right && !expanded,
		},
	]}
	style="--ink: {inkColor}; --lift: {lift}px; left: {cardX}px; width: {cardWidth}px; bottom: {cardBottom}px; height: {cardHeight}px; z-index: {layers.cardZIndex}; filter: {layers.cardFilter};"
	onpointerenter={handlePointerEnter}
	onpointerleave={handlePointerLeave}
>
	{#if expanded}
		<div
			data-scrollable
			class="min-h-0 flex-1 {folding
				? 'overflow-hidden'
				: 'overflow-y-auto'} px-3 pb-2 text-[12.5px] leading-relaxed text-foreground/90 {imageBox &&
			!imageBox.inset
				? 'pt-0'
				: 'pt-3'}"
			{@attach bindDismissClick(select)}
		>
			<div
				bind:contentRect={textRect}
				style={folding
					? `width: ${cardWidth - 2 * EVENT_CARD_BORDER_PX - UNFOLDED_PADDING_X}px`
					: undefined}
			>
				{#if image && imageBox}
					<button
						type="button"
						data-card-image
						class="block cursor-zoom-in focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-foreground {imageBox.inset
							? 'mx-auto'
							: '-mx-3 border-b border-[color-mix(in_srgb,var(--ink)_45%,transparent)]'}"
						style="width: {imageBox.width}px; margin-bottom: {EVENT_CARD_IMAGE_GAP_PX}px"
						aria-label={image.alt[$currentLocale]}
						{@attach bindPointerClick(openImage)}
						onclick={handleImageKeyboardClick}
					>
						<img
							src={getCardImageUrls(image).src}
							alt={image.alt[$currentLocale]}
							width={image.width}
							height={image.height}
							class="block w-full object-cover"
							style="height: {imageBox.height}px; filter: url(#{getDuotoneFilterId(ink)})"
							draggable="false"
						/>
					</button>
				{/if}
				{description}
				<SourcesNote {sources} {image} />
			</div>
		</div>
	{/if}

	<button
		bind:offsetHeight={footerHeight}
		type="button"
		class={[
			"event-card-footer w-full shrink-0 pl-3 pr-2.5 py-1.5 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-foreground",
			cardAlign,
			{
				"is-folded-open": expanded && !opensDown,
				"is-folded-open-down": expanded && opensDown,
			},
		]}
		aria-expanded={isSelected}
		{@attach bindPointerClick(select)}
		onclick={handleKeyboardClick}
	>
		<span
			class="block font-serif text-[14px] leading-[1.25] {isDimmed
				? 'text-muted'
				: 'text-foreground'} {expanded
				? 'line-clamp-2'
				: 'whitespace-nowrap overflow-hidden text-ellipsis'}"
		>
			{label}
		</span>
		<span class="block mt-0.5 font-serif whitespace-nowrap overflow-hidden text-ellipsis">
			<span class="text-[13px] font-semibold" style="color: {inkColor}">{cardDate}</span>
			{#if marginText}
				<span class="text-[12px] italic text-muted">{marginText}</span>
			{/if}
		</span>
	</button>
</div>

<!-- Talon line, drawn after its card. At rest it stays behind every card (a pile can cap
     its cards' z-index, so only that keeps talons from crossing lower cards). Hovered or
     selected, it comes to the card's z-index and, being after it, above the card's own
     shadow, which falls downwards and would dim the talon where it meets the card. It
     ends at the card's bottom edge, so it never covers the card. -->
{#if talonHitLength > 0}
	<div
		in:fadeIn|global={layout.event}
		out:fadeOut|global={layout.event}
		class="event-talon-line absolute pointer-events-none"
		style="{talonBoxStyle(EVENT_TALON_WIDTH_PX)} background: {inkColor};"
		aria-hidden="true"
	></div>
{/if}

{#if viewingImage && image}
	<CardImageViewer {image} onClose={() => (viewingImage = false)} />
{/if}

<style>
	/* Duration of every vertical move of a card and its talon; matches FOLD_ANIMATION_MS */
	.event-card,
	.event-talon-line {
		--event-settle: 0.22s;
	}

	/*
	 * Vertical moves glide: the card's bottom edge (lane changes and pile compression
	 * while panning or zooming, the hover lift) and the talon's height share one timing,
	 * so the talon's top follows the card's bottom. Horizontal position (left) is not
	 * animated: it follows the pan every frame, and the card must never lag its talon.
	 */
	.event-talon-line {
		transition: height var(--event-settle) ease;
	}

	/* Paper card washed with its ink, floating on a soft shadow */
	.event-card {
		background: color-mix(in srgb, var(--ink) 16%, var(--theme-surface-raised));
		border: 1px solid var(--ink);
		box-shadow: var(--theme-card-shadow);
		transform: translateY(calc(-1 * var(--lift)));
		transition:
			transform var(--event-settle) ease,
			bottom var(--event-settle) ease,
			box-shadow 0.18s ease;
	}

	.event-card.is-folding {
		transition:
			transform var(--event-settle) ease,
			bottom var(--event-settle) ease,
			box-shadow 0.18s ease,
			left var(--event-settle) ease,
			width var(--event-settle) ease,
			height var(--event-settle) ease;
	}

	.event-card.is-lifted {
		box-shadow: var(--theme-card-shadow-raised);
	}

	.event-card.is-receded {
		box-shadow: var(--theme-card-shadow-receded);
	}

	.event-card.is-selected {
		border-width: 2px;
	}

	/* The fold: a dotted ink line where the folded card used to end */
	.event-card-footer.is-folded-open {
		border-top: 1px dashed color-mix(in srgb, var(--ink) 60%, transparent);
	}

	/* Opening downwards, the description is below the title: the fold is under it */
	.event-card-footer.is-folded-open-down {
		border-bottom: 1px dashed color-mix(in srgb, var(--ink) 60%, transparent);
	}

	@media (prefers-reduced-motion: reduce) {
		.event-card,
		.event-card.is-folding,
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
