<script lang="ts">
import ThemeToggle from "#lib/components/header/ThemeToggle.svelte"
import ToggleSwitch from "#lib/components/header/ToggleSwitch.svelte"
import {
	debugAvailable,
	debugEnabled,
	toggleDebugEnabled,
} from "#lib/stores/debugStore.js"
import { displaySettings } from "#lib/stores/displayStore.js"
import { currentLocale } from "#lib/stores/localeStore.js"

const labels = {
	geologicalPeriods: {
		en: "Geological strata",
		fr: "Strates géologiques",
	},
	debug: {
		en: "Debug",
		fr: "Debug",
	},
}

function toggleGeologicalPeriods() {
	$displaySettings.showGeologicalPeriods =
		!$displaySettings.showGeologicalPeriods
}
</script>

<div class="flex items-center gap-4 large:gap-6">
	{#if debugAvailable}
		<ToggleSwitch
			label={labels.debug[$currentLocale]}
			checked={$debugEnabled}
			onToggle={toggleDebugEnabled}
			ariaLabel="Toggle debug mode"
		/>
	{/if}
	<ToggleSwitch
		label={labels.geologicalPeriods[$currentLocale]}
		checked={$displaySettings.showGeologicalPeriods}
		onToggle={toggleGeologicalPeriods}
		ariaLabel="Toggle geological periods display"
	/>
	<ThemeToggle />
</div>
