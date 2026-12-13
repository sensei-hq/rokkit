import { extent } from 'd3-array'

/**
 * Splits data into a Map of panels keyed by facet field value.
 * Preserves insertion order of first occurrence.
 *
 * @param {Object[]} data
 * @param {string} field
 * @returns {Map<unknown, Record<string, unknown>[]>}
 */
export function splitByField(data, field) {
	const map = new Map()
	for (const row of data) {
		const key = row[field]
		if (!map.has(key)) map.set(key, [])
		map.get(key).push(row)
	}
	return map
}

/** Geoms drawn from a zero baseline on the y (value) axis — their domain must include 0 (#230). */
export const BASELINE_Y_GEOMS = Object.freeze(['bar', 'area'])

/** Extend a numeric extent to include 0; an empty extent (`[undefined, undefined]`) passes through. */
function withZeroBaseline([lo, hi]) {
	return lo === undefined ? [lo, hi] : [Math.min(0, lo), Math.max(0, hi)]
}

/**
 * Computes x/y domains for each panel.
 *
 * A fixed domain handed to a panel overrides the zero baseline a single plot would apply, so
 * baseline-drawn geoms (bar, area) need the caller to ask for `includeZeroY` (#230) — otherwise
 * the smallest bar measures from the data minimum and draws with no height.
 *
 * @param {Map<unknown, Object[]>} panels
 * @param {{ x: string, y: string }} channels
 * @param {'fixed'|'free'|'free_x'|'free_y'} scalesMode
 * @param {{ includeZeroY?: boolean }} [opts]
 * @returns {Map<unknown, { xDomain: unknown[], yDomain: [number, number] }>}
 */
export function getFacetDomains(panels, channels, scalesMode = 'fixed', opts = {}) {
	const includeZeroY = opts.includeZeroY === true
	const { x: xf, y: yf } = channels
	const allData = [...panels.values()].flat()

	// Determine if x is categorical (string) or numeric
	const sampleXVal = allData.find((d) => d[xf] !== null && d[xf] !== undefined)?.[xf]
	const xIsCategorical = typeof sampleXVal === 'string'

	// Global domains (for fixed mode)
	const globalXDomain = xIsCategorical
		? [...new Set(allData.map((d) => d[xf]))]
		: extent(allData, (d) => Number(d[xf]))
	const rawGlobalY = extent(allData, (d) => Number(d[yf]))
	const globalYDomain = includeZeroY ? withZeroBaseline(rawGlobalY) : rawGlobalY

	const result = new Map()
	for (const [key, rows] of panels.entries()) {
		const freeX = scalesMode === 'free' || scalesMode === 'free_x'
		const freeY = scalesMode === 'free' || scalesMode === 'free_y'

		const xDomain = freeX
			? xIsCategorical
				? [...new Set(rows.map((d) => d[xf]))]
				: extent(rows, (d) => Number(d[xf]))
			: globalXDomain
		const rawYDomain = freeY ? extent(rows, (d) => Number(d[yf])) : globalYDomain
		const yDomain = freeY && includeZeroY ? withZeroBaseline(rawYDomain) : rawYDomain

		result.set(key, { xDomain, yDomain })
	}
	return result
}
