import { inferFieldType, inferOrientation } from '../lib/plot/scales.js'

/** Geoms that band the x channel even when it is numeric (a year, a week, a race rank). */
export const CATEGORICAL_X = Object.freeze(['bar', 'box', 'violin', 'jitter'])

/**
 * The effective field types, in precedence order (#229): a heatmap bands both axes; then the
 * caller's `xType`/`yType`; then inference — with x forced to `band` when a banding geom sits
 * on a continuous x/y pair and the caller set no `xType`.
 *
 * @param {{ xType?: string, yType?: string, inferredX: string, inferredY: string, hasBandGeom: boolean, hasHeatmapGeom: boolean }} args
 * @returns {{ xType: string, yType: string }}
 */
/** A banding geom on a continuous pair bands x — unless the caller set `xType`. */
function bandForcedByGeom({ xType, inferredX, hasBandGeom }, resolvedY) {
	return (
		xType === undefined && hasBandGeom && inferredX === 'continuous' && resolvedY === 'continuous'
	)
}

export function resolveFieldTypes(args) {
	if (args.hasHeatmapGeom) return { xType: 'band', yType: 'band' }
	const yType = args.yType ?? args.inferredY
	const xType = args.xType ?? (bandForcedByGeom(args, yType) ? 'band' : args.inferredX)
	return { xType, yType }
}

/**
 * Which way the chart reads, and how abstract (x-channel, y-channel) positions map to screen.
 *
 * Only a category-on-x chart flips: horizontal stands the band axis up the screen and lays the
 * value axis along it, with the x/y channels unchanged. A plain scatter has no band, so
 * `orientation` is a no-op for it.
 */
export class OrientationState {
	#config
	#channels
	#geoms

	/**
	 * @param {import('./PlotConfig.svelte.js').PlotConfig} config
	 * @param {import('./ChannelState.svelte.js').ChannelState} channels
	 * @param {import('./GeomRegistry.svelte.js').GeomRegistry} geoms
	 */
	constructor(config, channels, geoms) {
		this.#config = config
		this.#channels = channels
		this.#geoms = geoms
	}

	/** A mounted geom bands the x channel. */
	hasBandGeom = $derived(this.#geoms.list.some((g) => CATEGORICAL_X.includes(g.type)))

	/**
	 * A mounted heatmap bands BOTH axes (#229): a cell is drawn from each scale's bandwidth, so
	 * a continuous scale on either axis draws zero-size cells. Wins over `xType`/`yType`.
	 */
	hasHeatmapGeom = $derived(this.#geoms.list.some((g) => g.type === 'heatmap'))

	/**
	 * Field types of the effective x and y, with x forced to `band` when a banding geom sits on
	 * a continuous x/y pair. Null until both channels exist. Computed once for orientation and
	 * `bandIsX` both — they used to infer the same types twice.
	 */
	#types = $derived.by(() => {
		const { x, y } = this.#channels.effective
		if (!x || !y) return null
		return resolveFieldTypes({
			xType: this.#config.xType,
			yType: this.#config.yType,
			inferredX: inferFieldType(this.#config.data, x),
			inferredY: inferFieldType(this.#config.data, y),
			hasBandGeom: this.hasBandGeom,
			hasHeatmapGeom: this.hasHeatmapGeom
		})
	})

	/** The caller's override, else inferred: 'vertical' | 'horizontal' | 'none'. */
	orientation = $derived(
		this.#config.orientation ??
			(this.#types ? inferOrientation(this.#types.xType, this.#types.yType) : 'none')
	)
	/** The x channel is the categorical (band) axis. */
	bandIsX = $derived(this.#types?.xType === 'band')
	/** Rendered horizontally: the band axis stands up the screen. */
	flipped = $derived(this.orientation === 'horizontal' && this.bandIsX)

	/**
	 * Abstract (x-channel, y-channel) scale outputs to screen coordinates. Geoms compute
	 * `u = xScale(d[x])`, `v = yScale(d[y])`, then place them.
	 */
	place(u, v) {
		return this.flipped ? { x: v, y: u } : { x: u, y: v }
	}
}
