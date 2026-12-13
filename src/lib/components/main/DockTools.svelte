<script lang="ts">
import HelpButton from "#lib/components/header/HelpButton.svelte"
import LocaleSelector from "#lib/components/header/LocaleSelector.svelte"
import StrataToggle from "#lib/components/header/StrataToggle.svelte"
import ThemeToggle from "#lib/components/header/ThemeToggle.svelte"
import { helpHinted, helpOpen, toggleHelp } from "#lib/stores/helpStore.js"

/**
 * The header's buttons on small screens, where there is no header: in the navigation
 * dock, right of the zoom, on two rows (Earth's history and the theme, the language
 * and the help). The install button and the credits are in the help.
 */
</script>

<div class="grid grid-cols-[auto_auto] items-center justify-items-center gap-x-2 gap-y-1.5">
	<StrataToggle />
	<ThemeToggle />
	<LocaleSelector compact />
	<HelpButton open={$helpOpen} hinted={$helpHinted} onToggle={toggleHelp} />
</div>
