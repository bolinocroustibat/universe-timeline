<script lang="ts">
import DisplayToggles from "#lib/components/header/DisplayToggles.svelte"
import HelpButton from "#lib/components/header/HelpButton.svelte"
import InstallButton from "#lib/components/header/InstallButton.svelte"
import LocaleSelector from "#lib/components/header/LocaleSelector.svelte"
import HelpDrawer from "#lib/components/help/HelpDrawer.svelte"
import { SITE_TITLE } from "#lib/constants/site.js"
import { currentLocale } from "#lib/stores/localeStore.js"

let helpOpen = $state(false)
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
				<HelpButton open={helpOpen} onToggle={() => (helpOpen ? closeHelp() : (helpOpen = true))} />
			</div>
		</div>
	</nav>
</header>

{#if helpOpen}
	<HelpDrawer onClose={closeHelp} />
{/if}
