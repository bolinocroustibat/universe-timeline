<script lang="ts">
import HelpCallout from "#lib/components/help/HelpCallout.svelte"
import HelpCard from "#lib/components/help/HelpCard.svelte"
import HelpHill from "#lib/components/help/HelpHill.svelte"
import { currentLocale } from "#lib/stores/localeStore.js"
import { formatDate, formatDateRange } from "#lib/utils/formatters.js"

/**
 * The Cambrian explosion dissected: its card, talon and hill, with numbered callouts.
 * Its start (539 Ma ± 0.5) is far better dated than its end (520 Ma ± 6), so its two
 * slopes differ. Drawn from 560 to 500 Ma, 6 px per million years.
 */

const PX_PER_MA = 6
const AXIS = 132
const HILL = 36
const x = (ma: number): number => (ma + 560) * PX_PER_MA

const hill = {
	x0: x(-539.5),
	coreX0: x(-538.5),
	coreX1: x(-526),
	x1: x(-514),
}
const talonX = (hill.coreX0 + hill.coreX1) / 2
const card = { x: talonX - 82, y: 30, width: 164, height: 34 }
const TICKS = [-550, -540, -530, -520, -510]
/** Every other tick is labelled: a label is wider than a tick gap */
const LABELLED_TICKS = new Set([-550, -530, -510])

const title = { en: "Cambrian explosion", fr: "Explosion cambrienne" }
const dates = $derived(
	formatDateRange({
		start: -539_000_000,
		end: -520_000_000,
		startApprox: true,
		endApprox: true,
		locale: $currentLocale,
	}),
)
</script>

<svg class="block h-auto w-full" viewBox="-6 0 372 160" aria-hidden="true">
	<HelpHill {...hill} axisY={AXIS} height={HILL} ink={0} />
	<HelpCard {...card} ink={0} {talonX} talonTo={AXIS - HILL} />
	<text x={talonX} y={card.y + 15} text-anchor="middle" style="fill: var(--theme-foreground); font: 600 12px var(--font-serif)">{title[$currentLocale]}</text>
	<text x={talonX} y={card.y + 28} text-anchor="middle" style="fill: var(--ink-0); font: 600 10px var(--font-serif)">{dates}</text>
	<line x1="0" y1={AXIS} x2="360" y2={AXIS} style="stroke: var(--theme-foreground)"></line>
	{#each TICKS as ma (ma)}
		<line x1={x(ma)} y1={AXIS} x2={x(ma)} y2={AXIS + 4} style="stroke: var(--theme-foreground)"></line>
		{#if LABELLED_TICKS.has(ma)}
			<text x={x(ma)} y={AXIS + 16} text-anchor="middle" style="fill: var(--theme-muted); font: 9.5px var(--font-serif)">{formatDate(ma * 1_000_000, $currentLocale, false)}</text>
		{/if}
	{/each}
	<HelpCallout label="1" x={card.x} y={card.y + 10} cx={40} cy={20} />
	<HelpCallout label="2" x={talonX} y={80} cx={talonX - 40} cy={84} />
	<HelpCallout label="3" x={hill.x0 + 3} y={110} cx={92} cy={70} />
	<HelpCallout label="4" x={(hill.coreX0 + hill.coreX1) / 2 + 20} y={AXIS - HILL} cx={230} cy={82} />
	<HelpCallout label="5" x={hill.x1 - 14} y={124} cx={320} cy={92} />
</svg>
