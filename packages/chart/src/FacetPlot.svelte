<script lang="ts">
	import type { Snippet } from 'svelte'
	import { splitByField, getFacetDomains, BASELINE_Y_GEOMS } from './lib/plot/facet.js'
	import { distinct } from './lib/brewing/colors.js'
	import { specGeomProps } from './lib/plot/spec.js'
	import type { GeomSpec, PlotHelpers, PlotSpec } from './lib/plot/types.js'
	import PlotPanel from './FacetPlot/Panel.svelte'

	type Facet = { by: string; cols?: number; scales?: 'fixed' | 'free' | 'free_x' | 'free_y' }

	type Props = {
		data?: Record<string, unknown>[]
		/** A PlotChart spec with `facet`: every field reaches each panel (#237). The props below
		 *  build the same spec when there is none. */
		spec?: PlotSpec
		facet?: Facet
		x?: string
		y?: string
		color?: string
		fill?: string
		pattern?: string
		symbol?: string
		geom?: string
		stat?: string
		geoms?: GeomSpec[]
		helpers?: PlotHelpers
		panelWidth?: number
		panelHeight?: number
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
		children?: Snippet
	}

	let {
		data = [],
		spec = undefined,
		facet = undefined,
		x,
		y,
		fill = undefined,
		color = undefined,
		pattern = undefined,
		symbol = undefined,
		geom = 'bar',
		stat = 'identity',
		geoms = [],
		helpers = {},
		panelWidth,
		panelHeight,
		width = 900,
		height = 300,
		mode = undefined,
		grid = true,
		axes = true,
		legend = false,
		animate = true,
		tooltip = false,
		zoom = false,
		selectable = false,
		children
	}: Props = $props()

	// `fill` is accepted as an alias for `color` (bar/area semantics vs line/point)
	const colorChannel = $derived(fill ?? color)

	// Effective geom list: explicit array takes precedence; otherwise build from shorthand props
	const effectiveGeoms = $derived(
		geoms.length > 0
			? geoms
			: [
					{
						type: geom,
						stat,
						...(pattern !== undefined && { pattern }),
						...(symbol !== undefined && { symbol })
					}
				]
	)

	// The spec each panel draws: the caller's own, else one built from the props.
	const plotSpec = $derived(
		spec
			? { ...spec, geoms: spec.geoms ?? [] }
			: { x, y, color: colorChannel, geoms: effectiveGeoms }
	)
	const rows = $derived(spec?.data ?? data)
	const facetOf = $derived(spec?.facet ?? facet ?? { by: '' })
	const xField = $derived(plotSpec.x)
	const yField = $derived(plotSpec.y)

	const panels = $derived(splitByField(rows, facetOf.by))
	const scales = $derived(facetOf.scales ?? 'fixed')
	// Baseline-drawn geoms measure from zero; a fixed facet domain must include it (#230).
	const includeZeroY = $derived(plotSpec.geoms.some((g) => BASELINE_Y_GEOMS.includes(g.type)))
	// A stacked geom reaches its column total in each panel (#237): its channels name the stack.
	const stack = $derived.by(() => {
		for (const geom of plotSpec.geoms) {
			const props = specGeomProps(geom, plotSpec)
			const { stack: stacked, position } = props.options ?? {}
			if (!stacked && position !== 'stack' && position !== 'fill') continue
			const { x, color, fill, group, pattern } = props
			return {
				channels: { x, color, fill, group, pattern },
				position: position === 'fill' ? ('fill' as const) : ('stack' as const)
			}
		}
		return undefined
	})
	const domains = $derived(
		xField && yField
			? getFacetDomains(panels, { x: xField, y: yField }, scales, {
					includeZeroY,
					stack,
					xType: plotSpec.xType
				})
			: new Map()
	)

	// Global color domain ensures the same value maps to the same color in every panel.
	const colorField = $derived(plotSpec.color ?? plotSpec.fill)
	const colorDomain = $derived(colorField ? distinct(rows, colorField) : undefined)

	const cols = $derived(facetOf.cols ?? Math.min(panels.size, 3))
	const pw = $derived(panelWidth ?? Math.floor(width / cols))
	const ph = $derived(panelHeight ?? height)
</script>

<div data-facet-grid style:--facet-cols={cols}>
	{#each [...panels.entries()] as [facetValue, panelData] (`${facetValue}`)}
		<div data-facet-panel data-facet-value={facetValue}>
			<div data-facet-title>{facetValue}</div>
			<PlotPanel
				data={panelData}
				spec={plotSpec}
				{helpers}
				width={pw}
				height={ph}
				{mode}
				{grid}
				{axes}
				legend={false}
				{animate}
				{tooltip}
				{zoom}
				{selectable}
				xDomain={plotSpec.xDomain ?? domains.get(facetValue)?.xDomain}
				yDomain={plotSpec.yDomain ?? domains.get(facetValue)?.yDomain}
				colorDomain={plotSpec.colorDomain ?? colorDomain}
			>
				<!-- Render caller-supplied geoms inside every panel (each gets its own PlotState context) -->
				{@render children?.()}
			</PlotPanel>
		</div>
	{/each}
</div>

<!-- Single shared legend outside the grid -->
{#if legend}
	<div data-facet-legend>
		<!-- Legend content rendered by first panel; simplified for now -->
	</div>
{/if}
