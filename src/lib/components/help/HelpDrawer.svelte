<script lang="ts">
import { fade, fly } from "svelte/transition"
import StrataToggle from "#lib/components/header/StrataToggle.svelte"
import EventAnatomyFigure from "#lib/components/help/EventAnatomyFigure.svelte"
import LegendGlyph, {
	type LegendGlyphKind,
} from "#lib/components/help/LegendGlyph.svelte"
import NavigatorFigure from "#lib/components/help/NavigatorFigure.svelte"
import PeriodBoundaryFigure from "#lib/components/help/PeriodBoundaryFigure.svelte"
import { currentLocale } from "#lib/stores/localeStore.js"
import type { LocalizedText } from "#lib/types/index.js"

/**
 * The help drawer, under the header on the right: how to read the timeline (an event
 * dissected, the other shapes), how to navigate, Earth's history and the sources.
 */

interface Props {
	onClose: () => void
}

let { onClose }: Props = $props()

const ISSUES_URL =
	"https://github.com/bolinocroustibat/universe-timeline/issues"

const text = {
	title: { en: "How to read the timeline", fr: "Comment lire la frise" },
	close: { en: "Close help", fr: "Fermer l'aide" },
	example: {
		en: "Example: the Cambrian explosion, whose start is dated far more precisely than its end.",
		fr: "Exemple : l'explosion cambrienne, dont le début est bien mieux daté que la fin.",
	},
	shapes: { en: "Other shapes", fr: "Les autres formes" },
	inks: {
		en: "Card colours carry no meaning: they tell neighbours apart.",
		fr: "Les couleurs des cartes ne codent rien : elles distinguent les voisins.",
	},
	navigate: { en: "How to navigate", fr: "Comment naviguer" },
	linear: {
		en: "The scale is linear: a pixel stands for the same number of years everywhere, so human history only shows when you zoom far in.",
		fr: "L'échelle est linéaire : un pixel vaut le même nombre d'années partout, si bien que l'histoire humaine n'apparaît qu'en zoomant fortement.",
	},
	earth: { en: "Earth's history", fr: "L'histoire de la Terre" },
	strata: {
		en: "This button shows or hides Earth's history, at the top of the timeline, from its formation 4.57 billion years ago to today.",
		fr: "Ce bouton affiche ou masque l'histoire de la Terre, en haut de la frise, de sa formation il y a 4,57 milliards d'années à aujourd'hui.",
	},
	chart: {
		en: "Its divisions, their dates and colours follow geologists' international chart (International Commission on Stratigraphy).",
		fr: "Ses grandes divisions, leurs dates et leurs couleurs suivent la charte internationale des géologues (Commission internationale de stratigraphie).",
	},
	fade: {
		en: "The fade between two periods shows the uncertainty on the date of their boundary: the wider it is, the less precisely it is known. It spans ± 1.5 million years between the Cambrian and the Ordovician, but only ± 24,000 years between the Permian and the Triassic, so thin it only shows when you zoom far in.",
		fr: "Le fondu entre deux périodes représente l'incertitude sur la date de leur limite : plus il est large, moins on la connaît précisément. Il s'étend sur ± 1,5 million d'années entre le Cambrien et l'Ordovicien, mais ± 24 000 ans seulement entre le Permien et le Trias, si fin qu'il n'apparaît qu'en zoomant fortement.",
	},
	sources: { en: "Sources", fr: "Sources" },
	sourcesText: {
		en: "Each event rests on the most complete and reliable source, often the English Wikipedia article and the paper its date depends on.",
		fr: "Chaque événement s'appuie sur la source la plus complète et fiable, souvent l'article Wikipédia en anglais et l'article scientifique dont dépend la date.",
	},
	sourcesExample: {
		en: "For the Big Bang, for instance:",
		fr: "Pour le Big Bang, par exemple :",
	},
	mistake: { en: "Found a mistake?", fr: "Une erreur ?" },
	report: { en: "Report it on GitHub", fr: "Signalez-la sur GitHub" },
} satisfies Record<string, LocalizedText>

const anatomy: { label: string; term: LocalizedText; text: LocalizedText }[] = [
	{
		label: "1",
		term: { en: "The card", fr: "La carte" },
		text: {
			en: ", with its title and dates. Click it to read its description.",
			fr: ", avec son titre et ses dates. Cliquez-la pour lire sa description.",
		},
	},
	{
		label: "2",
		term: { en: "The talon", fr: "Le talon" },
		text: {
			en: " links the card to its margin on the time axis.",
			fr: " relie la carte à sa marge sur l'axe du temps.",
		},
	},
	{
		label: "3",
		term: { en: "Narrow slope", fr: "Pente étroite" },
		text: {
			en: ": the start is dated to ± 0.5 million years.",
			fr: " : le début est daté à ± 0,5 million d'années.",
		},
	},
	{
		label: "4",
		term: { en: "Plateau", fr: "Plateau" },
		text: {
			en: ": the span the event surely covers.",
			fr: " : la période que l'événement couvre à coup sûr.",
		},
	},
	{
		label: "5",
		term: { en: "Wide slope", fr: "Pente large" },
		text: {
			en: ": the end is dated to ± 6 million years.",
			fr: " : la fin est datée à ± 6 millions d'années.",
		},
	},
]

const shapes: {
	kind: LegendGlyphKind
	term: LocalizedText
	text: LocalizedText
}[] = [
	{
		kind: "point",
		term: { en: "Single line", fr: "Trait seul" },
		text: {
			en: "A precise date, or a margin too narrow at this zoom: zoom in and its hill appears.",
			fr: "Date précise, ou marge trop étroite pour ce zoom : zoomez et la colline apparaît.",
		},
	},
	{
		kind: "bell",
		term: { en: "Bell", fr: "Cloche" },
		text: {
			en: "An uncertain date. Its width spans the range, centred on the date given (the card's “±”).",
			fr: "Date incertaine. La largeur couvre la fourchette, centrée sur la date retenue (le « ± » de la carte).",
		},
	},
	{
		kind: "wall",
		term: { en: "Wall", fr: "Mur" },
		text: {
			en: "A precisely known bound: a straight edge instead of a slope.",
			fr: "Limite connue avec précision : un bord droit remplace la pente.",
		},
	},
	{
		kind: "interval",
		term: { en: "Spread card", fr: "Carte étalée" },
		text: {
			en: "A margin wider than the card: the card stretches over it.",
			fr: "Marge plus large que la carte : la carte s'étend au-dessus d'elle.",
		},
	},
	{
		kind: "period",
		term: { en: "Fade between periods", fr: "Fondu entre périodes" },
		text: {
			en: "The boundary between two geological periods, known to within the fade's width.",
			fr: "Limite entre deux périodes géologiques, connue à la largeur du fondu près.",
		},
	},
]

const navigation: {
	label: string
	term: LocalizedText
	text: LocalizedText
}[] = [
	{
		label: "A",
		term: { en: "The navigator", fr: "Le navigateur" },
		text: {
			en: " shows the whole of history, from the Big Bang to today. Tap a landmark to go there.",
			fr: " montre toute l'histoire, du Big Bang à aujourd'hui. Touchez un repère pour y aller.",
		},
	},
	{
		label: "B",
		term: { en: "Its window", fr: "Sa fenêtre" },
		text: {
			en: " is the part of history on screen. Drag it to travel.",
			fr: " est la part de l'histoire affichée. Faites-la glisser pour voyager.",
		},
	},
	{
		label: "C",
		term: { en: "The − + buttons", fr: "Les boutons − +" },
		text: {
			en: " narrow or widen the window; the wheel and pinch do the same, around the pointer.",
			fr: " rétrécissent ou élargissent la fenêtre ; la molette et le pincement font de même, autour du pointeur.",
		},
	},
	{
		label: "D",
		term: { en: "The view", fr: "La vue" },
		text: {
			en: " fills in as you zoom: minor events appear, and margins too thin to draw become hills.",
			fr: " s'enrichit en zoomant : les événements secondaires apparaissent, et les marges trop fines pour être dessinées deviennent des collines.",
		},
	},
]

const exampleSources = [
	{
		label: "Wikipedia: Big Bang",
		url: "https://en.wikipedia.org/wiki/Big_Bang",
	},
	{
		label: "Planck Collaboration 2020",
		url: "https://doi.org/10.1051/0004-6361/201833910",
	},
]

let closeButton: HTMLButtonElement | undefined = $state()

$effect(() => {
	closeButton?.focus()
})

// In the capture phase, before Main.svelte's own Escape, which would also close the
// unfolded event behind the drawer
function handleKeydown(event: KeyboardEvent): void {
	if (event.key !== "Escape") return
	event.stopPropagation()
	onClose()
}
</script>

<svelte:window onkeydowncapture={handleKeydown} />

<div
	class="fixed inset-x-0 bottom-0 top-[var(--header-height)] z-[9000] bg-background/55"
	transition:fade={{ duration: 150 }}
	onclick={onClose}
	aria-hidden="true"
></div>

<div
	id="help-drawer"
	role="dialog"
	aria-modal="true"
	aria-labelledby="help-drawer-title"
	class="help-drawer fixed right-0 bottom-0 top-[var(--header-height)] z-[9001] w-[min(420px,100%)] overflow-y-auto overscroll-contain border-l border-foreground bg-surface-raised px-5 pt-5 pb-6 text-[13px] leading-normal text-foreground shadow-[-5px_0_0_var(--theme-offset-shadow)]"
	transition:fly={{ x: 60, duration: 180 }}
>
	<div class="flex items-start justify-between gap-3">
		<h2 id="help-drawer-title" class="font-serif text-[19px] leading-tight font-semibold">
			{text.title[$currentLocale]}
		</h2>
		<button
			type="button"
			bind:this={closeButton}
			class="-mt-1 -mr-1 grid size-7 shrink-0 place-items-center cursor-pointer text-lg text-muted transition-colors hover:text-foreground focus:outline-none focus-visible:ring-1 focus-visible:ring-accent"
			aria-label={text.close[$currentLocale]}
			title={text.close[$currentLocale]}
			onclick={onClose}
		>
			×
		</button>
	</div>
	<p class="mt-0.5 mb-3 text-xs text-muted">{text.example[$currentLocale]}</p>

	<EventAnatomyFigure />
	<ol class="mt-2 grid gap-1.5 text-[12.5px]">
		{#each anatomy as item (item.label)}
			<li class="flex items-start gap-1.5">
				<span class="callout">{item.label}</span>
				<span><b class="font-semibold">{item.term[$currentLocale]}</b>{item.text[$currentLocale]}</span>
			</li>
		{/each}
	</ol>

	<div class="mt-4">
		<details open>
			<summary>{text.shapes[$currentLocale]}</summary>
			<div class="grid gap-2 pt-2 text-[12.5px]">
				<dl class="grid gap-1">
					{#each shapes as shape (shape.kind)}
						<div class="flex items-center gap-3">
							<dt><LegendGlyph kind={shape.kind} /></dt>
							<dd class="leading-snug">
								<b class="block text-[13px] font-semibold">{shape.term[$currentLocale]}</b>
								{shape.text[$currentLocale]}
							</dd>
						</div>
					{/each}
				</dl>
				<p class="text-xs text-muted">{text.inks[$currentLocale]}</p>
			</div>
		</details>

		<details open>
			<summary>{text.navigate[$currentLocale]}</summary>
			<div class="grid gap-2 pt-2 text-[12.5px]">
				<p>{text.linear[$currentLocale]}</p>
				<NavigatorFigure />
				<ol class="grid gap-1.5">
					{#each navigation as item (item.label)}
						<li class="flex items-start gap-1.5">
							<span class="callout">{item.label}</span>
							<span><b class="font-semibold">{item.term[$currentLocale]}</b>{item.text[$currentLocale]}</span>
						</li>
					{/each}
				</ol>
			</div>
		</details>

		<details open>
			<summary>{text.earth[$currentLocale]}</summary>
			<div class="grid gap-2 pt-2 text-[12.5px]">
				<div class="flex items-center gap-2.5">
					<div class="shrink-0"><StrataToggle /></div>
					<p>{text.strata[$currentLocale]}</p>
				</div>
				<p>{text.chart[$currentLocale]}</p>
				<PeriodBoundaryFigure />
				<p>{text.fade[$currentLocale]}</p>
			</div>
		</details>

		<details>
			<summary>{text.sources[$currentLocale]}</summary>
			<div class="grid gap-2 pt-2 text-[12.5px]">
				<p>{text.sourcesText[$currentLocale]}</p>
				<p class="text-xs text-muted">{text.sourcesExample[$currentLocale]}</p>
				<ul class="flex flex-wrap gap-1.5">
					{#each exampleSources as source (source.url)}
						<li>
							<a
								href={source.url}
								target="_blank"
								rel="noopener noreferrer"
								class="block border border-border px-2 py-px text-[11.5px] text-muted transition-colors hover:border-accent hover:text-accent"
							>
								{source.label}
							</a>
						</li>
					{/each}
				</ul>
				<p>
					{text.mistake[$currentLocale]}
					<a href={ISSUES_URL} target="_blank" rel="noopener noreferrer" class="text-accent underline-offset-2 hover:underline">
						{text.report[$currentLocale]}</a>.
				</p>
			</div>
		</details>
	</div>
</div>

<style>
	.callout {
		display: inline-grid;
		place-items: center;
		flex-shrink: 0;
		width: 17px;
		height: 17px;
		margin-top: 1px;
		border-radius: 50%;
		background: var(--theme-foreground);
		color: var(--theme-background);
		font-size: 10.5px;
		font-weight: 600;
	}

	details {
		border-top: 1px solid var(--theme-border);
		padding-block: 10px;
	}

	details:last-of-type {
		border-bottom: 1px solid var(--theme-border);
	}

	summary {
		display: flex;
		justify-content: space-between;
		gap: 8px;
		cursor: pointer;
		list-style: none;
		font-family: var(--font-serif);
		font-size: 15px;
		font-weight: 600;
	}

	summary::-webkit-details-marker {
		display: none;
	}

	summary::after {
		content: "+";
		font-family: var(--font-sans);
		font-weight: 400;
		color: var(--theme-muted);
	}

	details[open] summary::after {
		content: "−";
	}

	summary:focus-visible {
		outline: 1px solid var(--theme-accent);
		outline-offset: 2px;
	}
</style>
