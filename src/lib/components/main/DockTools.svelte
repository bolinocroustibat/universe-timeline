<script lang="ts">
import HelpButton from "#lib/components/header/HelpButton.svelte"
import LocaleSelector from "#lib/components/header/LocaleSelector.svelte"
import StrataToggle from "#lib/components/header/StrataToggle.svelte"
import SurpriseButton from "#lib/components/header/SurpriseButton.svelte"
import ThemeToggle from "#lib/components/header/ThemeToggle.svelte"
import { helpHinted, helpOpen, toggleHelp } from "#lib/stores/helpStore.js"

/**
 * The header's buttons on small screens, where there is no header: in the navigation
 * dock, right of the zoom, on one row: Surprise me, Earth's history, the theme (one button that
 * switches it), the language and the help. The install button and the credits are in the help.
 */
</script>

<div class="flex items-center gap-2">
	<SurpriseButton />
	<StrataToggle />
	<ThemeToggle compact />
	<LocaleSelector compact />
	<HelpButton open={$helpOpen} hinted={$helpHinted} hintPlacement="above" onToggle={toggleHelp} />
</div>
