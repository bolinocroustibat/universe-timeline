<script lang="ts">
import { currentLocale } from "#lib/stores/localeStore.js"

/** The credits: author, version (its release notes) and source code. */

const labels = {
	source: { en: "source code", fr: "code source" },
}
</script>

<div class="flex items-center gap-3 large:gap-4 font-serif italic text-[11px] text-muted whitespace-nowrap min-w-0 overflow-hidden">
	<span>
		By
		<a href="https://adriencarpentier.com" target="_blank" rel="noopener noreferrer" class="underline-offset-2 hover:underline hover:text-accent transition-colors">bolino</a>
	</span>
	<a href="https://github.com/bolinocroustibat/universe-timeline/releases/tag/{__APP_VERSION__}" target="_blank" rel="noopener noreferrer" class="underline-offset-2 hover:underline hover:text-accent transition-colors">
		v{__APP_VERSION__}
	</a>
	<a href="https://github.com/bolinocroustibat/universe-timeline" target="_blank" rel="noopener noreferrer" class="underline-offset-2 hover:underline hover:text-accent transition-colors">
		{labels.source[$currentLocale]}
	</a>
</div>
