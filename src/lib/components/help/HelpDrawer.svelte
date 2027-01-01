<script lang="ts">
import { fade, fly } from "svelte/transition"
import Credits from "#lib/components/footer/Credits.svelte"
import InstallButton from "#lib/components/header/InstallButton.svelte"
import StrataToggle from "#lib/components/header/StrataToggle.svelte"
import SurpriseButton from "#lib/components/header/SurpriseButton.svelte"
import EventAnatomyFigure from "#lib/components/help/EventAnatomyFigure.svelte"
import HelpZoomFigure from "#lib/components/help/HelpZoomFigure.svelte"
import LegendGlyph, {
	type LegendGlyphKind,
} from "#lib/components/help/LegendGlyph.svelte"
import PeriodBoundaryFigure from "#lib/components/help/PeriodBoundaryFigure.svelte"
import { SITE_TITLE } from "#lib/constants/site.js"
import { currentLocale } from "#lib/stores/localeStore.js"
import type { LocalizedText } from "#lib/types/index.js"

/**
 * The help drawer, under the header on the right: zooming as its introduction, then how
 * to read an event (one dissected, the legend), drawing a random one (the die), showing
 * Earth's history and the sources. Written as a user's guide, not in the imperative.
 */

interface Props {
	onClose: () => void
}

let { onClose }: Props = $props()

const ISSUES_URL =
	"https://github.com/bolinocroustibat/universe-timeline/issues"

const text = {
	title: { en: "How to use the timeline", fr: "Comment utiliser la frise" },
	zoom: {
		en: "As on a map, the closer you zoom, the more you see: from afar, only the major events show, and the others appear as you zoom in. Zooming works with the mouse wheel, by pinching the screen, with the ↑ and ↓ arrow keys (← and → move along the timeline) or with the controls at the bottom of the screen:",
		fr: "Comme sur une carte, plus on zoome, plus on voit de détails : de loin, seuls les grands événements s'affichent, les autres apparaissent en zoomant. On zoome à la molette, en pinçant l'écran, avec les flèches ↑ et ↓ du clavier (← et → déplacent la frise) ou avec les commandes en bas de l'écran :",
	},
	scale: {
		en: "Durations are to scale, so that all of human history fits in a thin sliver at the far right, visible only when zooming far in.",
		fr: "Les durées sont à l'échelle, si bien que toute l'histoire humaine tient dans un mince trait tout à droite, visible seulement en zoomant fortement.",
	},
	events: { en: "Reading an event", fr: "Lire un événement" },
	close: { en: "Close help", fr: "Fermer l'aide" },
	example: {
		en: "Each event stands above the time axis, and the shape drawn beneath it shows how certain its dates are. For example, the Cambrian explosion, whose start is dated far more precisely than its end:",
		fr: "Chaque événement se tient au-dessus de l'axe du temps, et la forme dessinée sous lui montre à quel point ses dates sont sûres. Par exemple, l'explosion cambrienne, dont le début est bien mieux daté que la fin :",
	},
	shapes: {
		en: "Depending on what is known of its dates, the shape changes:",
		fr: "Selon ce qu'on sait des dates, la forme change :",
	},
	inks: {
		en: "Colours and hatch directions carry no meaning: they only tell neighbouring events apart.",
		fr: "Les couleurs et le sens des hachures ne codent rien : ils servent seulement à distinguer les événements voisins.",
	},
	earth: {
		en: "Showing Earth's history",
		fr: "Afficher l'histoire de la Terre",
	},
	strata: {
		en: "This button shows its geological ages at the top of the timeline, from its formation 4.57 billion years ago to today.",
		fr: "Ce bouton affiche ses âges géologiques en haut de la frise, de sa formation il y a 4,57 milliards d'années à aujourd'hui.",
	},
	chart: {
		en: "Its divisions, their dates and colours follow geologists' international chart.",
		fr: "Ses grandes divisions, leurs dates et leurs couleurs suivent la charte internationale des géologues.",
	},
	fade: {
		en: "The fade between two periods shows the uncertainty on the date of their boundary: the wider it is, the less precisely it is known. It spans ± 1.5 million years between the Cambrian and the Ordovician, but only ± 24,000 years between the Permian and the Triassic, so thin it only shows when you zoom far in.",
		fr: "Le fondu entre deux périodes représente l'incertitude sur la date de leur limite : plus il est large, moins on la connaît précisément. Il s'étend sur ± 1,5 million d'années entre le Cambrien et l'Ordovicien, mais ± 24 000 ans seulement entre le Permien et le Trias, si fin qu'il n'apparaît qu'en zoomant fortement.",
	},
	surpriseTitle: {
		en: "Drawing a random event",
		fr: "Tirer un événement au hasard",
	},
	surprise: {
		en: "This button flies to an event drawn at random and opens its card.",
		fr: "Ce bouton emmène vers un événement tiré au hasard et ouvre sa carte.",
	},
	sources: { en: "Sources", fr: "Sources" },
	sourcesText: {
		en: "Each event and each of Earth's periods rests on the most complete and reliable sources, most often the English Wikipedia article and the paper its dates depend on.",
		fr: "Chaque événement et chaque période de la Terre s'appuient sur les sources les plus complètes et fiables, le plus souvent l'article Wikipédia en anglais et l'article scientifique dont dépendent ses dates.",
	},
	mistake: { en: "Found a mistake? It can be", fr: "Une erreur ?" },
	report: { en: "reported on GitHub", fr: "La signaler sur GitHub" },
} satisfies Record<string, LocalizedText>

const anatomy: { label: string; term: LocalizedText; text: LocalizedText }[] = [
	{
		label: "1",
		term: { en: "The event", fr: "L'événement" },
		text: {
			en: ": its name and dates. Clicking or tapping it opens its description.",
			fr: " : son nom et ses dates. Un clic ou un toucher ouvre sa description.",
		},
	},
	{
		label: "2",
		term: { en: "Its start", fr: "Son début" },
		text: {
			en: " is fairly precisely dated (± 0.5 million years): the slope is narrow.",
			fr: " est daté assez précisément (± 0,5 million d'années) : la pente est étroite.",
		},
	},
	{
		label: "3",
		term: { en: "Its certain span", fr: "Sa période certaine" },
		text: {
			en: ": we are sure it took place over the whole flat top.",
			fr: " : il a eu lieu à coup sûr sur tout le haut plat.",
		},
	},
	{
		label: "4",
		term: { en: "Its end", fr: "Sa fin" },
		text: {
			en: " is far more uncertain (± 6 million years): the slope is wide.",
			fr: " est bien plus incertaine (± 6 millions d'années) : la pente est large.",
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
		term: { en: "Precise date", fr: "Date précise" },
		text: {
			en: "Or an uncertainty too small to see at this zoom: it shows when zooming in.",
			fr: "Ou incertitude trop petite pour être visible à ce zoom : elle apparaît en zoomant.",
		},
	},
	{
		kind: "bell",
		term: { en: "Uncertain date", fr: "Date incertaine" },
		text: {
			en: "The hill spans every possible date. The card gives the date chosen, with its “±”.",
			fr: "La colline couvre toutes les dates possibles. La carte donne la date retenue, avec son « ± ».",
		},
	},
	{
		kind: "wall",
		term: { en: "Precise start or end", fr: "Début ou fin précis" },
		text: {
			en: "A straight edge: this bound is precisely known.",
			fr: "Un bord droit : cette limite est connue précisément.",
		},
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
		<div>
			<p class="font-serif text-[11px] font-semibold tracking-[0.14em] uppercase text-muted">
				{SITE_TITLE[$currentLocale]}
			</p>
			<h2 id="help-drawer-title" class="font-serif text-[19px] leading-tight font-semibold">
				{text.title[$currentLocale]}
			</h2>
		</div>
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
	<div class="mt-2 mb-4 grid gap-2.5 text-[12.5px]">
		<p>{text.zoom[$currentLocale]}</p>
		<HelpZoomFigure />
		<p>{text.scale[$currentLocale]}</p>
	</div>

	<section>
		<h3>{text.events[$currentLocale]}</h3>
		<p class="mt-1 mb-3 text-xs text-muted">{text.example[$currentLocale]}</p>

		<EventAnatomyFigure />
		<ol class="mt-2 grid gap-1.5 text-[12.5px]">
			{#each anatomy as item (item.label)}
				<li class="flex items-start gap-1.5">
					<span class="callout">{item.label}</span>
					<span><b class="font-semibold">{item.term[$currentLocale]}</b>{item.text[$currentLocale]}</span>
				</li>
			{/each}
		</ol>

		<p class="mt-4 text-[12.5px]">{text.shapes[$currentLocale]}</p>
		<dl class="mt-1 grid gap-1 text-[12.5px]">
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
		<p class="mt-1 text-xs text-muted">{text.inks[$currentLocale]}</p>
	</section>

	<!-- The buttons in the titles work: the die closes the help, which would hide the flight -->
	<section>
		<div class="flex items-center gap-2.5">
			<SurpriseButton onRequest={onClose} />
			<h3>{text.surpriseTitle[$currentLocale]}</h3>
		</div>
		<p class="pt-2 text-[12.5px]">{text.surprise[$currentLocale]}</p>
	</section>

	<section>
		<div class="flex items-center gap-2.5">
			<StrataToggle />
			<h3>{text.earth[$currentLocale]}</h3>
		</div>
		<div class="grid gap-2 pt-2 text-[12.5px]">
			<p>{text.strata[$currentLocale]}</p>
			<p>{text.chart[$currentLocale]}</p>
			<PeriodBoundaryFigure />
			<p>{text.fade[$currentLocale]}</p>
		</div>
	</section>

	<section>
		<h3>{text.sources[$currentLocale]}</h3>
		<div class="grid gap-2 pt-2 text-[12.5px]">
			<p>{text.sourcesText[$currentLocale]}</p>
			<p>
				{text.mistake[$currentLocale]}
				<a href={ISSUES_URL} target="_blank" rel="noopener noreferrer" class="text-accent underline-offset-2 hover:underline">
					{text.report[$currentLocale]}</a>.
			</p>
		</div>
	</section>

	<!-- Small screens: what the header and the credits line hold there, as they are hidden -->
	<div class="mt-4 flex items-center justify-between gap-3 large:hidden">
		<Credits />
		<InstallButton />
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

	section {
		border-top: 1px solid var(--theme-border);
		padding-block: 10px;
	}

	section:last-of-type {
		border-bottom: 1px solid var(--theme-border);
	}

	h3 {
		font-family: var(--font-serif);
		font-size: 15px;
		font-weight: 600;
	}
</style>
