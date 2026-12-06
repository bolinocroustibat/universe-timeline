<script lang="ts">
import type { NavigatorMilestoneIcon } from "#lib/constants/navigatorMilestones.js"

/**
 * Navigator milestone icons, drawn as small engravings: one ink (currentColor, so they
 * follow the theme), fine lines and hatched shading, like the event hills and the
 * day/night switch.
 */

interface Props {
	icon: NavigatorMilestoneIcon
}

let { icon }: Props = $props()
</script>

<svg viewBox="0 0 32 32" class="h-full w-full overflow-visible" aria-hidden="true">
	{#if icon === "big-bang"}
		<defs>
		<pattern id="milestone-hatch-bigbang" width="1.8" height="1.8" patternUnits="userSpaceOnUse" patternTransform="rotate(20)">
		<rect width=".7" height="1.8" fill="currentColor"/>
		</pattern>
		</defs>
		<path d="M29.72 18.78 L19.76 17.87 L22 21.3 L18.32 19.5 L19.97 27.85 L16.26 20.19 L14.71 22.37 L14.13 19.76 L6.07 27.24 L12.5 18.32 L7.47 18.86 L11.81 16.26 L5.22 13.81 L12.24 14.13 L10.75 11.37 L13.68 12.5 L11.71 3.2 L15.74 11.81 L17.69 7.67 L17.87 12.24 L23.95 7.01 L19.5 13.68 L21.69 14.09 L20.19 15.74 Z" fill="url(#milestone-hatch-bigbang)" stroke="currentColor" stroke-width="1.1" stroke-linejoin="miter"/>
		<circle cx="16" cy="16" r="2.4" fill="currentColor"/>
		<g fill="none" stroke="currentColor" stroke-width=".7" stroke-dasharray="2.5 3">
		<circle cx="16" cy="16" r="15.2"/>
		</g>
		<circle cx="2.5" cy="9" r="1" fill="currentColor"/>
		<circle cx="29" cy="22" r="0.9" fill="currentColor"/>
		<circle cx="27" cy="5" r="0.7" fill="currentColor"/>
		<circle cx="5" cy="27" r="0.8" fill="currentColor"/>
		<circle cx="30.5" cy="13" r="0.5" fill="currentColor"/>
		<circle cx="1.5" cy="19" r="0.6" fill="currentColor"/>
		<circle cx="17" cy="0.8" r="0.6" fill="currentColor"/>
		<circle cx="12" cy="31" r="0.6" fill="currentColor"/>
	{:else if icon === "milky-way"}
		<defs>
		<pattern id="milestone-hatch-galaxy" width="2.2" height="2.2" patternUnits="userSpaceOnUse" patternTransform="rotate(-30)">
		<rect width=".7" height="2.2" fill="currentColor"/>
		</pattern>
		</defs>
		<g fill="none" stroke="currentColor" stroke-linecap="round">
		<path d="M16 16 C 20 12, 27 14, 26 20 C 25 26, 15 28, 9 24" stroke-width="1.3"/>
		<path d="M16 16 C 12 20, 5 18, 6 12 C 7 6, 17 4, 23 8" stroke-width="1.3"/>
		<path d="M16 16 C 19 14, 23 16, 22 19" stroke-width=".8"/>
		<path d="M16 16 C 13 18, 9 16, 10 13" stroke-width=".8"/>
		</g>
		<ellipse cx="16" cy="16" rx="3.2" ry="2.4" fill="url(#milestone-hatch-galaxy)" stroke="currentColor" stroke-width="1"/>
		<circle cx="27" cy="27" r=".6" fill="currentColor"/>
		<circle cx="5" cy="27" r=".5" fill="currentColor"/>
	{:else if icon === "solar-system"}
		<defs>
		<pattern id="milestone-hatch-sun" width="2.2" height="2.2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
		<rect width=".7" height="2.2" fill="currentColor"/>
		</pattern>
		</defs>
		<g fill="none" stroke="currentColor" stroke-width="1" stroke-linejoin="round">
		<path d="M24.94 14.92 L30 16 L24.94 17.08"/>
		<path d="M24.28 19.53 L28.12 23 L23.2 21.4"/>
		<path d="M21.4 23.2 L23 28.12 L19.53 24.28"/>
		<path d="M17.08 24.94 L16 30 L14.92 24.94"/>
		<path d="M12.47 24.28 L9 28.12 L10.6 23.2"/>
		<path d="M8.8 21.4 L3.88 23 L7.72 19.53"/>
		<path d="M7.06 17.08 L2 16 L7.06 14.92"/>
		<path d="M7.72 12.47 L3.88 9 L8.8 10.6"/>
		<path d="M10.6 8.8 L9 3.88 L12.47 7.72"/>
		<path d="M14.92 7.06 L16 2 L17.08 7.06"/>
		<path d="M19.53 7.72 L23 3.88 L21.4 8.8"/>
		<path d="M23.2 10.6 L28.12 9 L24.28 12.47"/>
		</g>
		<circle cx="16" cy="16" r="7.5" fill="url(#milestone-hatch-sun)" stroke="currentColor" stroke-width="1.3"/>
		<circle cx="27.5" cy="16" r="1.4" fill="none" stroke="currentColor" stroke-width=".8"/>
	{:else if icon === "life"}
		<g fill="none" stroke="currentColor" stroke-linecap="round">
		<path d="M16 1 L17.99 2.25 L19.81 3.5 L21.32 4.75 L22.39 6 L22.94 7.25 L22.91 8.5 L22.32 9.75 L21.2 11 L19.66 12.25 L17.81 13.5 L15.82 14.75 L13.84 16 L12.04 17.25 L10.56 18.5 L9.53 19.75 L9.04 21 L9.12 22.25 L9.76 23.5 L10.92 24.75 L12.5 26 L14.37 27.25 L16.37 28.5 L18.34 29.75 L20.11 31" stroke-width="1.4"/>
		<path d="M16 1 L14.01 2.25 L12.19 3.5 L10.68 4.75 L9.61 6 L9.06 7.25 L9.09 8.5 L9.68 9.75 L10.8 11 L12.34 12.25 L14.19 13.5 L16.18 14.75 L18.16 16 L19.96 17.25 L21.44 18.5 L22.47 19.75 L22.96 21 L22.88 22.25 L22.24 23.5 L21.08 24.75 L19.5 26 L17.63 27.25 L15.63 28.5 L13.66 29.75 L11.89 31" stroke-width="1.4"/>
		<line x1="19.11" y1="3" x2="12.89" y2="3" stroke-width=".8"/>
		<line x1="22.52" y1="6.2" x2="9.48" y2="6.2" stroke-width=".8"/>
		<line x1="22.54" y1="9.4" x2="9.46" y2="9.4" stroke-width=".8"/>
		<line x1="19.16" y1="12.6" x2="12.84" y2="12.6" stroke-width=".8"/>
		<line x1="14.15" y1="15.8" x2="17.85" y2="15.8" stroke-width=".8"/>
		<line x1="10.09" y1="19" x2="21.91" y2="19" stroke-width=".8"/>
		<line x1="9.1" y1="22.2" x2="22.9" y2="22.2" stroke-width=".8"/>
		<line x1="11.7" y1="25.4" x2="20.3" y2="25.4" stroke-width=".8"/>
		</g>
	{:else if icon === "oxygen"}
		<g fill="none" stroke="currentColor">
		<circle cx="12" cy="20" r="6" stroke-width="1.2"/>
		<circle cx="21" cy="11" r="4.2" stroke-width="1.1"/>
		<circle cx="23" cy="23" r="2.6" stroke-width="1"/>
		<circle cx="9" cy="8" r="1.8" stroke-width=".8"/>
		<path d="M8.5 17.5 a4 4 0 0 1 3 -2" stroke-width=".7"/>
		<path d="M19 9.5 a2.6 2.6 0 0 1 2 -1.2" stroke-width=".6"/>
		</g>
		<text x="12" y="22.6" text-anchor="middle" font-family="Fraunces" font-size="6.5" font-weight="600" fill="currentColor">O₂</text>
	{:else if icon === "complex-cells"}
		<defs>
		<pattern id="milestone-hatch-cell" width="2" height="2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
		<rect width=".7" height="2" fill="currentColor"/>
		</pattern>
		</defs>
		<path d="M6 15 C6 6, 18 4, 24 8 C30 12, 28 24, 20 27 C11 30, 6 23, 6 15 Z" fill="none" stroke="currentColor" stroke-width="1.3"/>
		<circle cx="17" cy="16" r="5" fill="url(#milestone-hatch-cell)" stroke="currentColor" stroke-width="1.1"/>
		<circle cx="18" cy="15" r="1.4" fill="currentColor"/>
		<path d="M9 20 q2 1 3 -1 M23 10 q1 2 3 1 M10 10 q2 -1 3 1" fill="none" stroke="currentColor" stroke-width=".8" stroke-linecap="round"/>
	{:else if icon === "vertebrates"}
		<defs>
		<pattern id="milestone-hatch-fish" width="2" height="2" patternUnits="userSpaceOnUse" patternTransform="rotate(60)">
		<rect width=".7" height="2" fill="currentColor"/>
		</pattern>
		</defs>
		<path d="M3 16 C8 8, 19 8, 24 16 C19 24, 8 24, 3 16 Z" fill="none" stroke="currentColor" stroke-width="1.3"/>
		<path d="M24 16 L30 10 L28.5 16 L30 22 Z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>
		<path d="M8 16 C11 12, 17 12, 21 16 C17 20, 11 20, 8 16 Z" fill="url(#milestone-hatch-fish)" opacity=".7"/>
		<circle cx="7" cy="14.5" r="1.1" fill="currentColor"/>
		<path d="M10.5 11.5 Q9 16 10.5 20.5" fill="none" stroke="currentColor" stroke-width=".9"/>
		<path d="M13 10 L15 7.5 L18 10" fill="none" stroke="currentColor" stroke-width=".9"/>
	{/if}
</svg>
