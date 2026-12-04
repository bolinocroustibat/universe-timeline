<script lang="ts">
interface Props {
	disabled?: boolean
	onPointerDown: () => void
}

let { disabled = false, onPointerDown }: Props = $props()
</script>

<button
	data-pan-arrow
	{disabled}
	onpointerdown={onPointerDown}
	class="absolute left-4 top-1/2 -translate-y-1/2 w-11 h-11 bg-background/90 border border-foreground flex items-center justify-center z-[1001] text-foreground transition-colors duration-200 disabled:opacity-30 disabled:cursor-not-allowed enabled:hover:bg-surface enabled:hover:cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
	aria-label="Pan timeline left"
>
	<svg 
		class="w-5 h-5" aria-hidden="true" 
		fill="none" 
		stroke="currentColor" 
		viewBox="0 0 24 24"
	>
		<path 
			stroke-linecap="round" 
			stroke-linejoin="round" 
			stroke-width="1.5" 
			d="M15 19l-7-7 7-7"
		/>
	</svg>
</button>
