<script lang="ts">
import { currentLocale } from "#lib/stores/localeStore.js"
import {
	type ColorScheme,
	colorScheme,
	setColorScheme,
} from "#lib/stores/themeStore.js"

/**
 * Day/night switch: two square halves, an engraved sun and a crescent moon hatched like
 * the event hills. The current mode is underlined in the accent and drawn in full ink;
 * the other one is faded until hovered.
 *
 * `compact`: a single square showing the current mode, which a tap switches, for the
 * navigation dock on small screens (DockTools).
 */

let { compact = false }: { compact?: boolean } = $props()
// Both the header's and the dock's toggles are in the page: their patterns need own ids
const uid = $props.id()

const labels = {
	group: { en: "Theme", fr: "Thème" },
	light: { en: "Day mode", fr: "Mode jour" },
	dark: { en: "Night mode", fr: "Mode nuit" },
	switchTo: {
		light: { en: "Switch to day mode", fr: "Passer en mode jour" },
		dark: { en: "Switch to night mode", fr: "Passer en mode nuit" },
	},
}

const modes: ColorScheme[] = ["light", "dark"]

const nextScheme: ColorScheme = $derived(
	$colorScheme === "dark" ? "light" : "dark",
)

/** Sun rays, every 30°, long and short in turn (in a 24×24 box) */
const SUN_RAYS = Array.from({ length: 12 }, (_, i) => ({
	angle: i * 30,
	y1: i % 2 ? 3.4 : 1.8,
}))
</script>

{#snippet icon(mode: ColorScheme)}
	<svg class="h-[18px] w-[18px] overflow-visible" viewBox="0 0 24 24" aria-hidden="true">
		<defs>
			<pattern
				id="theme-hatch-{uid}-{mode}"
				width="2.6"
				height="2.6"
				patternUnits="userSpaceOnUse"
				patternTransform="rotate(45)"
			>
				<rect width="0.9" height="2.6" fill="currentColor"></rect>
			</pattern>
		</defs>
		{#if mode === "light"}
			<circle
				cx="12"
				cy="12"
				r="4.6"
				fill="url(#theme-hatch-{uid}-light)"
				stroke="currentColor"
				stroke-width="1.3"
			></circle>
			<g stroke="currentColor" stroke-width="1.3" stroke-linecap="round">
				{#each SUN_RAYS as ray (ray.angle)}
					<line x1="12" y1={ray.y1} x2="12" y2="5.2" transform="rotate({ray.angle} 12 12)"></line>
				{/each}
			</g>
		{:else}
				<path
					d="M15.8 3.6a8.6 8.6 0 1 0 4.6 12.1A7 7 0 0 1 15.8 3.6Z"
					fill="url(#theme-hatch-{uid}-dark)"
					stroke="currentColor"
					stroke-width="1.3"
					stroke-linejoin="round"
				></path>
				<circle cx="18.6" cy="5.2" r="0.9" fill="currentColor"></circle>
				<circle cx="21" cy="9" r="0.6" fill="currentColor"></circle>
			{/if}
		</svg>
	{/snippet}

	{#if compact}
		<button
			type="button"
			class="theme-toggle-half is-current grid h-[26px] w-8 place-items-center border border-border cursor-pointer transition-colors duration-200 focus:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-accent"
			aria-label={labels.switchTo[nextScheme][$currentLocale]}
			title={labels.switchTo[nextScheme][$currentLocale]}
			onclick={() => setColorScheme(nextScheme)}
		>
			{@render icon($colorScheme)}
		</button>
	{:else}
	<div
		class="theme-toggle inline-flex border border-border"
		role="group"
		aria-label={labels.group[$currentLocale]}
	>
		{#each modes as mode, index (mode)}
			<button
				type="button"
				class={[
					"theme-toggle-half grid h-[26px] w-8 place-items-center cursor-pointer transition-colors duration-200 focus:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-accent",
					{
						"border-l border-border": index > 0,
						"is-active": $colorScheme === mode,
					},
				]}
				aria-pressed={$colorScheme === mode}
				aria-label={labels[mode][$currentLocale]}
				title={labels[mode][$currentLocale]}
				onclick={() => setColorScheme(mode)}
			>
				{@render icon(mode)}
			</button>
		{/each}
	</div>
{/if}

<style>
	.theme-toggle-half {
		color: var(--theme-muted);
		opacity: 0.55;
	}

	/* Compact: the current mode, in full ink, no accent since a tap switches it */
	.theme-toggle-half.is-current {
		color: var(--theme-foreground);
		opacity: 1;
	}

	.theme-toggle-half:hover {
		color: var(--theme-foreground);
		opacity: 1;
	}

	/* Current mode: full ink, a light accent wash and an accent underline */
	.theme-toggle-half.is-active {
		color: var(--theme-foreground);
		opacity: 1;
		background: color-mix(in srgb, var(--theme-accent) 16%, transparent);
		box-shadow: inset 0 -2px 0 var(--theme-accent);
	}
</style>
