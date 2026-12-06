<script lang="ts">
import { currentLocale } from "#lib/stores/localeStore.js"

const labels = {
	source: { en: "source code", fr: "code source" },
	issue: { en: "report an issue", fr: "signaler un problème" },
}
</script>

<!-- Credits: a tiny line under the navigation dock, out of the way -->
<!-- As high as the margin above the navigation dock: --dock-gap (app.css) -->
<footer class="h-[var(--dock-gap)] bg-background flex-shrink-0">
	<div class="h-full px-[var(--dock-inline)] flex items-center justify-end gap-4">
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
			<a href="https://github.com/bolinocroustibat/universe-timeline/issues" target="_blank" rel="noopener noreferrer" class="hidden large:inline underline-offset-2 hover:underline hover:text-accent transition-colors">
				{labels.issue[$currentLocale]}
			</a>
		</div>
	</div>
</footer>
