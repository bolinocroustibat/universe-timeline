<script lang="ts">
import Zoom from "#lib/components/footer/Zoom.svelte"
import { currentLocale } from "#lib/stores/localeStore.js"

const labels = {
	source: { en: "source code", fr: "code source" },
	issue: { en: "report an issue", fr: "signaler un problème" },
}
</script>

<footer class="h-16 bg-background border-t border-foreground flex-shrink-0">
	<div class="h-full px-4 sm:px-6 lg:px-7 flex items-center justify-between gap-4">
		<div class="flex items-center gap-3 sm:gap-4 font-serif italic text-[13px] text-muted whitespace-nowrap min-w-0 overflow-hidden">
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
			<a href="https://github.com/bolinocroustibat/universe-timeline/issues" target="_blank" rel="noopener noreferrer" class="hidden lg:inline underline-offset-2 hover:underline hover:text-accent transition-colors">
				{labels.issue[$currentLocale]}
			</a>
		</div>
		<Zoom />
	</div>
</footer>
