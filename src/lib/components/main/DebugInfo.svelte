<script lang="ts">
import {
	isForcedLandscape,
	MAX_ZOOM_LEVEL,
	MIN_MINOR_LABEL_SPACING_PX,
} from "#lib/constants/index.js"
import { contentDebug, debugEnabled } from "#lib/stores/debugStore.js"
import { currentLocale } from "#lib/stores/localeStore.js"
import { colorScheme } from "#lib/stores/themeStore.js"
import {
	type DebugSections,
	type DebugValue,
	roundForDebug,
} from "#lib/utils/debugSnapshot.js"
import { formatDate, formatLargeNumber } from "#lib/utils/yearFormat.js"
import { PUBLIC_ENV } from "$app/env/public"

interface Props {
	zoomLevel: number
	viewportYearSpan: number
	yearsPerPixel: number
	majorTickInterval: number
	minorTickInterval: number
	viewportWidth: number
	leftEdgeYear: number
	rightEdgeYear: number
	centerYear: number
	isPastPresent: boolean
	isBeforeStart: boolean
	thumbCenterX: number
	thumbLeftX: number
	thumbWidth: number
	centerTimelinePercent: number
}

let {
	zoomLevel,
	viewportYearSpan,
	yearsPerPixel,
	majorTickInterval,
	minorTickInterval,
	viewportWidth,
	leftEdgeYear,
	rightEdgeYear,
	centerYear,
	isPastPresent,
	isBeforeStart,
	thumbCenterX,
	thumbLeftX,
	thumbWidth,
	centerTimelinePercent,
}: Props = $props()

const minorLabelSpacingPx = $derived(
	yearsPerPixel > 0 ? minorTickInterval / yearsPerPixel : 0,
)
const showMinorLabels = $derived(
	minorLabelSpacingPx >= MIN_MINOR_LABEL_SPACING_PX,
)

let windowWidth = $state(0)
let windowHeight = $state(0)

// What the timeline holds comes first, then the environment and the view
const contentSections = $derived.by(() => {
	const { Data, ...rest } = $contentDebug
	return { data: Data, rest }
})

// Every section, as plain values: rendered below and copied as JSON
const sections: DebugSections = $derived({
	...(contentSections.data ? { Data: contentSections.data } : {}),
	Environment: {
		version: __APP_VERSION__,
		env: PUBLIC_ENV,
		locale: $currentLocale,
		theme: $colorScheme,
		window: `${windowWidth}×${windowHeight}`,
		devicePixelRatio:
			windowWidth > 0 && typeof window !== "undefined"
				? window.devicePixelRatio
				: null,
		forcedLandscape:
			windowWidth > 0 && typeof window !== "undefined"
				? isForcedLandscape()
				: null,
	},
	"Zoom & Scale": {
		level: `${zoomLevel} / ${MAX_ZOOM_LEVEL}`,
		viewportSpanYears: viewportYearSpan,
		yearsPerPx: roundForDebug(yearsPerPixel, 2),
	},
	Viewport: {
		widthPx: viewportWidth,
		center: formatDate(centerYear, $currentLocale),
		centerYear: roundForDebug(centerYear),
		leftEdgeYear: roundForDebug(leftEdgeYear),
		rightEdgeYear: roundForDebug(rightEdgeYear),
		pastPresent: isPastPresent,
		beforeStart: isBeforeStart,
	},
	Ticks: {
		majorYears: majorTickInterval,
		minorYears: minorTickInterval,
		minorSpacingPx: roundForDebug(minorLabelSpacingPx),
		minorLabels: showMinorLabels,
	},
	Navigator: {
		thumbCenterPx: roundForDebug(thumbCenterX),
		thumbLeftPx: roundForDebug(thumbLeftX),
		thumbWidthPx: roundForDebug(thumbWidth),
		centerOnAxisPercent: roundForDebug(centerTimelinePercent),
	},
	...contentSections.rest,
})

const formatValue = (value: DebugValue): string =>
	value === null
		? "—"
		: typeof value === "boolean"
			? value
				? "yes"
				: "no"
			: typeof value === "number"
				? formatLargeNumber(value, "en", { maximumFractionDigits: 2 })
				: value

let copied = $state(false)

async function copyState(): Promise<void> {
	const state = {
		...sections,
		userAgent: typeof navigator !== "undefined" ? navigator.userAgent : null,
	}
	try {
		await navigator.clipboard.writeText(JSON.stringify(state, null, 2))
		copied = true
		setTimeout(() => {
			copied = false
		}, 1500)
	} catch (error) {
		console.error("DebugInfo: could not copy the state", error)
	}
}

// Closing the panel turns debug mode off, and Main.svelte drops `debug` from the URL
function closeDebugInfo(): void {
	debugEnabled.set(false)
}
</script>

<svelte:window bind:innerWidth={windowWidth} bind:innerHeight={windowHeight} />

<div class="absolute top-20 left-4 bottom-4 overflow-y-auto bg-surface/95 text-foreground border border-border p-4 rounded-lg space-y-3 font-mono text-xs w-80 max-w-[calc(100vw-2rem)] z-[9999]">
	<div class="flex items-center gap-2 pr-6">
		<button
			onclick={copyState}
			class="px-2 py-1 rounded border border-border text-muted hover:text-foreground hover:bg-border transition-colors"
		>
			{copied ? "Copied ✓" : "Copy state"}
		</button>
	</div>

	<!-- Close button -->
	<button
		onclick={closeDebugInfo}
		class="absolute top-2 right-2 w-6 h-6 flex items-center justify-center text-muted hover:text-foreground hover:bg-border rounded transition-colors"
		aria-label="Close debug info"
	>
		<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
			<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
		</svg>
	</button>

	{#each Object.entries(sections) as [title, values] (title)}
		<div class="space-y-0.5">
			<div class="text-accent font-semibold border-b border-border pb-1 mb-1">{title}</div>
			{#each Object.entries(values) as [key, value] (key)}
				<div class="flex justify-between gap-3">
					<span class="text-muted shrink-0">{key}</span>
					<span class="text-right break-all">{formatValue(value)}</span>
				</div>
			{/each}
		</div>
	{/each}
</div>
