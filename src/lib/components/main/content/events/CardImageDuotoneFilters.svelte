<script lang="ts">
import { EVENT_INK_COUNT } from "#lib/constants/index.js"
import { colorScheme } from "#lib/stores/themeStore.js"
import { getDuotoneFilterId, getDuotoneTables } from "#lib/utils/cardImage.js"

/**
 * The SVG filters that print card images in two tones, one per ink: the image's
 * luminance runs from the paper to the ink at night (a light print on dark paper), and
 * from the ink to the paper by day. The colours are read from the theme (app.css), so
 * the filters are rebuilt when it changes.
 */

type DuotoneFilter = { id: string; tables: [string, string, string] }

let filters = $state<DuotoneFilter[]>([])

$effect(() => {
	const scheme = $colorScheme
	const style = getComputedStyle(document.documentElement)
	const paper = style.getPropertyValue("--theme-surface-raised")
	filters = Array.from({ length: EVENT_INK_COUNT }, (_, ink) => {
		const color = style.getPropertyValue(`--ink-${ink}`)
		return {
			id: getDuotoneFilterId(ink),
			tables:
				scheme === "light"
					? getDuotoneTables(color, paper)
					: getDuotoneTables(paper, color),
		}
	})
})
</script>

<svg class="absolute size-0" aria-hidden="true">
	<defs>
		{#each filters as filter (filter.id)}
			<filter id={filter.id} color-interpolation-filters="sRGB">
				<feColorMatrix
					type="matrix"
					values=".2126 .7152 .0722 0 0  .2126 .7152 .0722 0 0  .2126 .7152 .0722 0 0  0 0 0 1 0"
				/>
				<feComponentTransfer>
					<feFuncR type="table" tableValues={filter.tables[0]} />
					<feFuncG type="table" tableValues={filter.tables[1]} />
					<feFuncB type="table" tableValues={filter.tables[2]} />
				</feComponentTransfer>
			</filter>
		{/each}
	</defs>
</svg>
