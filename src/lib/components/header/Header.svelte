<script lang="ts">
import DisplayToggles from "#lib/components/header/DisplayToggles.svelte"
import InstallButton from "#lib/components/header/InstallButton.svelte"
import LocaleSelector from "#lib/components/header/LocaleSelector.svelte"
import ShareButton from "#lib/components/header/ShareButton.svelte"
import { SITE_TITLE } from "#lib/constants/site.js"
import { currentLocale } from "#lib/stores/localeStore.js"
</script>

<!-- Lower on small screens, and aligned with the navigation dock: --header-height and
     --dock-inline (app.css) -->
<header class="h-[var(--header-height)] bg-background border-b border-foreground flex-shrink-0">
	<nav class="h-full mx-auto px-[var(--dock-inline)] flex items-center justify-between gap-4">
		<h1 class="font-serif text-xl large:text-2xl font-semibold tracking-tight text-foreground whitespace-nowrap">
			{SITE_TITLE[$currentLocale]}
		</h1>
		<div class="flex items-center gap-5 large:gap-6">
			<div class="flex items-center gap-2">
				<InstallButton />
				<ShareButton />
			</div>
			<DisplayToggles />
			<LocaleSelector />
		</div>
	</nav>
</header>
