<script lang="ts">
import Credits from "#lib/components/footer/Credits.svelte"
</script>

<!-- Credits: a tiny line under the navigation dock, out of the way. As high as the
     margin above the navigation dock: --dock-gap (app.css). On small screens it stays
     as that margin, and the credits move to the help (HelpDrawer) -->
<footer class="h-[var(--dock-gap)] bg-background flex-shrink-0">
	<div class="hidden h-full px-[var(--dock-inline)] large:flex items-center justify-end gap-4">
		<Credits />
	</div>
</footer>
