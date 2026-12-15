import { extent } from 'd3-array'
import { stackDomain } from './domains.js'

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
 * The y extent of one panel's rows: a stacked bar reaches its column total (the builder's own
 * rule, `stackDomain`), anything else the plain extent of its values.
 *
 * @param {Object[]} rows
 * @param {string} yf
 * @param {{ channels: Record<string, string|undefined>, position?: 'stack'|'fill' } | undefined} stack
 */
function valueExtent(rows, yf, stack) {
	const stacked = stack ? stackDomain(rows, { ...stack.channels, y: yf }, stack.position) : null
	return stacked ?? extent(rows, (d) => Number(d[yf]))
}

/** The union of numeric extents, ignoring empty ones. */
function unionExtent(extents) {
	const present = extents.filter(([lo]) => lo !== undefined)
	if (present.length === 0) return [undefined, undefined]
	return [Math.min(...present.map(([lo]) => lo)), Math.max(...present.map(([, hi]) => hi))]
}

/**
 * Computes x/y domains for each panel.
 *
 * A fixed domain handed to a panel overrides the zero baseline a single plot would apply, so
 * baseline-drawn geoms (bar, area) need the caller to ask for `includeZeroY` (#230) — otherwise
 * the smallest bar measures from the data minimum and draws with no height.
 *
 * A stacked bar reaches its column total, so a stacking caller passes `stack` (#237): each
 * panel's stacks are summed within that panel, and a fixed domain spans the tallest of them.
 * `xType` forces the x domain kind as it does a single plot's scale: 'band' keeps numeric x
 * values as categories, 'continuous' reads numeric strings as numbers.
 *
 * @param {Map<unknown, Object[]>} panels
 * @param {{ x: string, y: string }} channels
 * @param {'fixed'|'free'|'free_x'|'free_y'} scalesMode
 * @param {{ includeZeroY?: boolean, stack?: { channels: Record<string, string|undefined>, position?: 'stack'|'fill' }, xType?: 'band'|'continuous' }} [opts]
 * @returns {Map<unknown, { xDomain: unknown[], yDomain: [number, number] }>}
 */
export function getFacetDomains(panels, channels, scalesMode = 'fixed', opts = {}) {
	const includeZeroY = opts.includeZeroY === true
	const { x: xf, y: yf } = channels
	const allData = [...panels.values()].flat()

	// Categorical (band) or numeric x: the spec's xType first, else the values' own type
	const sampleXVal = allData.find((d) => d[xf] !== null && d[xf] !== undefined)?.[xf]
	const xIsCategorical = opts.xType ? opts.xType === 'band' : typeof sampleXVal === 'string'
	const xDomainOf = (rows) =>
		xIsCategorical ? [...new Set(rows.map((d) => d[xf]))] : extent(rows, (d) => Number(d[xf]))

	const panelY = new Map(
		[...panels.entries()].map(([key, rows]) => [key, valueExtent(rows, yf, opts.stack)])
	)
	const withBaseline = (domain) => (includeZeroY ? withZeroBaseline(domain) : domain)

	// Global domains (for fixed mode)
	const globalXDomain = xDomainOf(allData)
	const globalYDomain = withBaseline(
		opts.stack ? unionExtent([...panelY.values()]) : extent(allData, (d) => Number(d[yf]))
	)

	const result = new Map()
	for (const [key, rows] of panels.entries()) {
		const freeX = scalesMode === 'free' || scalesMode === 'free_x'
		const freeY = scalesMode === 'free' || scalesMode === 'free_y'

		const xDomain = freeX ? xDomainOf(rows) : globalXDomain
		const yDomain = freeY ? withBaseline(panelY.get(key)) : globalYDomain

		result.set(key, { xDomain, yDomain })
	}
	return result
}
