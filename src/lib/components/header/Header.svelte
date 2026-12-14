<script lang="ts">
import DisplayToggles from "#lib/components/header/DisplayToggles.svelte"
import HelpButton from "#lib/components/header/HelpButton.svelte"
import InstallButton from "#lib/components/header/InstallButton.svelte"
import LocaleSelector from "#lib/components/header/LocaleSelector.svelte"
import HelpDrawer from "#lib/components/help/HelpDrawer.svelte"
import { SITE_TITLE } from "#lib/constants/site.js"
import {
	closeHelp,
	helpHinted,
	helpOpen,
	toggleHelp,
} from "#lib/stores/helpStore.js"
import { currentLocale } from "#lib/stores/localeStore.js"
import { safeGetItem, safeSetItem } from "#lib/utils/safeStorage.js"

/** Set once the help button has been pointed out, on a first visit */
const HELP_HINT_SEEN_KEY = "helpHintSeen"
/** How long the bubble pointing out the help stays, without a click or a key */
const HELP_HINT_DURATION_MS = 10_000
// On a first visit, a bubble points out the help button until the first click or key
// anywhere, or for a few seconds. Not when arriving on a shared event or period, which
// it would distract from.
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
	helpHinted.set(true)

	const stop = () => {
		helpHinted.set(false)
		window.removeEventListener("pointerdown", handlePointerDown, true)
		window.removeEventListener("keydown", stop, true)
		window.clearTimeout(timer)
	}
	// The bubble is gone before its own click: a press on it opens the help here
	const handlePointerDown = (e: PointerEvent) => {
		const onHint =
			e.target instanceof Element && e.target.closest("[data-help-hint]")
		stop()
		if (onHint) {
			e.preventDefault()
			helpOpen.set(true)
		}
	}
	const timer = window.setTimeout(stop, HELP_HINT_DURATION_MS)
	window.addEventListener("pointerdown", handlePointerDown, { capture: true })
	window.addEventListener("keydown", stop, { capture: true })
	return stop
})
</script>

<!-- Aligned with the navigation dock: --dock-inline (app.css). Hidden on small screens,
     where its buttons move to the navigation dock (DockTools) and the title shows a
     moment on load (TitleFlash), so the timeline gets the height -->
<header class="hidden large:block h-[var(--header-height)] bg-background border-b border-foreground flex-shrink-0">
	<nav class="h-full mx-auto px-[var(--dock-inline)] flex items-center justify-between gap-4">
		<h1 class="font-serif text-xl large:text-2xl font-semibold tracking-tight text-foreground whitespace-nowrap">
			{SITE_TITLE[$currentLocale]}
		</h1>
		<div class="flex items-center gap-5 large:gap-6">
			<InstallButton />
			<DisplayToggles />
			<LocaleSelector />
			<HelpButton open={$helpOpen} hinted={$helpHinted} onToggle={toggleHelp} />
		</div>
	</nav>
</header>

{#if $helpOpen}
	<HelpDrawer onClose={closeHelp} />
{/if}
