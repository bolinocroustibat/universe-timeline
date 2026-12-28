<script lang="ts">
import StrataToggle from "#lib/components/header/StrataToggle.svelte"
import SurpriseButton from "#lib/components/header/SurpriseButton.svelte"
import ThemeToggle from "#lib/components/header/ThemeToggle.svelte"
import ToggleSwitch from "#lib/components/header/ToggleSwitch.svelte"
import {
	debugAvailable,
	debugEnabled,
	toggleDebugEnabled,
} from "#lib/stores/debugStore.js"
</script>

<div class="flex items-center gap-4 large:gap-6">
	{#if debugAvailable}
		<ToggleSwitch
			label="Debug"
			checked={$debugEnabled}
			onToggle={toggleDebugEnabled}
			ariaLabel="Toggle debug mode"
		/>
	{/if}
	<div class="flex items-center gap-2">
		<SurpriseButton />
		<StrataToggle />
		<ThemeToggle />
	</div>
</div>
