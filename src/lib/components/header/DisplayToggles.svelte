<script lang="ts">
import StrataToggle from "#lib/components/header/StrataToggle.svelte"
import SurpriseButton from "#lib/components/header/SurpriseButton.svelte"
import ThemeToggle from "#lib/components/header/ThemeToggle.svelte"
</script>

<div class="flex items-center gap-4 large:gap-6">
	<div class="flex items-center gap-2">
		<SurpriseButton />
		<StrataToggle />
		<ThemeToggle />
	</div>
</div>
