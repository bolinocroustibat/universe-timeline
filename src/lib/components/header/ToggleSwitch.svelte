<script lang="ts">
interface Props {
	label: string
	checked: boolean
	ariaLabel: string
	onToggle: () => void
}

let { label, checked, ariaLabel, onToggle }: Props = $props()
</script>

<button
	onclick={onToggle}
	class="flex items-center gap-2 text-sm cursor-pointer whitespace-nowrap transition-colors duration-200 focus:outline-none focus-visible:ring-1 focus-visible:ring-accent {checked
		? 'text-foreground'
		: 'text-muted hover:text-foreground'}"
	role="switch"
	aria-checked={checked}
	aria-label={ariaLabel}
>
	<span
		class="inline-flex h-3.5 w-3.5 items-center justify-center border-[1.5px] border-foreground"
		aria-hidden="true"
	>
		{#if checked}
			<svg class="h-2.5 w-2.5" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2">
				<path d="M2 6.5l2.5 2.5L10 3" />
			</svg>
		{/if}
	</span>
	<span>{label}</span>
</button>
