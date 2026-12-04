<script lang="ts">
import DisplayToggles from "#lib/components/header/DisplayToggles.svelte"
import LocaleSelector from "#lib/components/header/LocaleSelector.svelte"
import { SITE_TITLE } from "#lib/constants/site.js"
import { currentLocale } from "#lib/stores/localeStore.js"
</script>

<header class="h-14 bg-background border-b border-foreground flex-shrink-0">
	<nav class="h-full mx-auto px-4 sm:px-6 lg:px-7 flex items-center justify-between gap-4">
		<h1 class="font-serif text-xl sm:text-2xl font-semibold tracking-tight text-foreground whitespace-nowrap">
			{SITE_TITLE[$currentLocale]}
		</h1>
		<div class="flex items-center gap-5 sm:gap-6">
			<DisplayToggles />
			<LocaleSelector />
		</div>
	</nav>
</header>
