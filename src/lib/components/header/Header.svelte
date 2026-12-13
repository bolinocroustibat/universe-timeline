<script lang="ts">
import DisplayToggles from "#lib/components/header/DisplayToggles.svelte"
import HelpButton from "#lib/components/header/HelpButton.svelte"
import InstallButton from "#lib/components/header/InstallButton.svelte"
import LocaleSelector from "#lib/components/header/LocaleSelector.svelte"
import HelpDrawer from "#lib/components/help/HelpDrawer.svelte"
import { SITE_TITLE } from "#lib/constants/site.js"
import { currentLocale } from "#lib/stores/localeStore.js"
import { safeGetItem, safeSetItem } from "#lib/utils/safeStorage.js"

let helpOpen = $state(false)

/** Set once the help button has been pointed out, on a first visit */
const HELP_HINT_SEEN_KEY = "helpHintSeen"
// On a first visit, a halo points out the help button until the first click anywhere.
// Not when arriving on a shared event or period, which the halo would distract from.
let helpHinted = $state(false)
$effect(() => {
	const params = new URLSearchParams(window.location.search)
	if (
		safeGetItem(HELP_HINT_SEEN_KEY) ||
		params.has("event") ||
		params.has("period")
	) {
		return
	}
	safeSetItem(HELP_HINT_SEEN_KEY, "1")
	helpHinted = true
	const stop = () => {
		helpHinted = false
	}
	window.addEventListener("pointerdown", stop, { once: true, capture: true })
	return () => window.removeEventListener("pointerdown", stop, true)
})
let helpButton: HTMLDivElement | undefined = $state()

function closeHelp(): void {
	helpOpen = false
	helpButton?.querySelector("button")?.focus()
}
</script>

<!-- Lower on small screens, and aligned with the navigation dock: --header-height and
     --dock-inline (app.css) -->
<header class="h-[var(--header-height)] bg-background border-b border-foreground flex-shrink-0">
	<nav class="h-full mx-auto px-[var(--dock-inline)] flex items-center justify-between gap-4">
		<h1 class="font-serif text-xl large:text-2xl font-semibold tracking-tight text-foreground whitespace-nowrap">
			{SITE_TITLE[$currentLocale]}
		</h1>
		<div class="flex items-center gap-5 large:gap-6">
			<InstallButton />
			<DisplayToggles />
			<LocaleSelector />
			<div bind:this={helpButton}>
				<HelpButton open={helpOpen} hinted={helpHinted} onToggle={() => (helpOpen ? closeHelp() : (helpOpen = true))} />
			</div>
		</div>
	</nav>
</header>

{#if helpOpen}
	<HelpDrawer onClose={closeHelp} />
{/if}
