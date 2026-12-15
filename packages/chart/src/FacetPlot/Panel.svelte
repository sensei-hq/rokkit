<script lang="ts">
	import type { Snippet } from 'svelte'
	import PlotChart from '../Plot.svelte'
	import type { GeomSpec, PlotHelpers, PlotSpec } from '../lib/plot/types.js'

	type Props = {
		data?: Record<string, unknown>[]
		/** The facet's spec, as a PlotChart takes it; its own data and domains are set here. */
		spec?: PlotSpec
		x?: string
		y?: string
		color?: string
		geoms?: GeomSpec[]
		helpers?: PlotHelpers
		width?: number
		height?: number
		mode?: 'light' | 'dark'
		grid?: boolean
		axes?: boolean
		legend?: boolean
		animate?: boolean
		tooltip?: boolean
		zoom?: boolean
		selectable?: boolean
		xDomain?: unknown[]
		yDomain?: [number, number]
		colorDomain?: unknown[]
		children?: Snippet
	}

	let {
		data = [],
		spec = undefined,
		x,
		y,
		color,
		geoms = [],
		helpers = {},
		width,
		height,
		mode,
		grid,
		axes = true,
		legend,
		animate = true,
		tooltip = false,
		zoom = false,
		selectable = false,
		xDomain,
		yDomain,
		colorDomain,
		children
	}: Props = $props()

	// The whole spec reaches the panel (stack, xType/yType, labels …), with this panel's rows and
	// the shared domains, so PlotState draws every panel on the same scales (#237).
	const panelSpec = $derived({
		x,
		y,
		color,
		geoms,
		...spec,
		facet: undefined,
		data,
		xDomain,
		yDomain,
		colorDomain
	})
</script>

<PlotChart
	spec={panelSpec}
	{helpers}
	{width}
	{height}
	{mode}
	{grid}
	{axes}
	{legend}
	{animate}
	{tooltip}
	{zoom}
	{selectable}
>
	{@render children?.()}
</PlotChart>
