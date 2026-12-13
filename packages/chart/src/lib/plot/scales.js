import { scaleBand, scaleLinear } from 'd3-scale'
import { extent } from 'd3-array'

/**
 * Continuous iff every present value is an actual number (#229).
 *
 * The value's own type wins: a numeric-looking STRING ("06", "2024") is a category, not a
 * quantity. Counting it as continuous gave a heatmap hour axis a linear scale — no
 * bandwidth, so every cell drew at width 0 — and invented numeric ticks over the labels.
 * Callers holding numbers as text who want a linear axis say so (`type: 'continuous'`,
 * or `xType`/`yType` on the spec).
 *
 * @param {unknown[]} values
 */
function isContinuousValues(values) {
	const present = values.filter((v) => v !== null && v !== undefined)
	return present.length > 0 && present.every((v) => typeof v === 'number' && !Number.isNaN(v))
}

/** A band scale over the distinct present values, raw (numbers stay numbers). */
function bandScale(values, range, padding) {
	const domain = [...new Set(values)].filter((v) => v !== null && v !== undefined)
	return scaleBand()
		.domain(domain)
		.range(range)
		.padding(padding ?? 0.2)
}

export function inferFieldType(data, field) {
	const values = data.map((d) => d[field])
	return isContinuousValues(values) ? 'continuous' : 'band'
}

export function inferOrientation(xType, yType) {
	if (xType === 'band' && yType === 'continuous') return 'vertical'
	if (yType === 'band' && xType === 'continuous') return 'horizontal'
	return 'none'
}

/**
 * opts.type ('band' | 'continuous') and opts.band force the scale kind ahead of inference;
 * band wins over a continuous type (a heatmap cell needs a bandwidth whatever was asked).
 */
export function buildUnifiedXScale(datasets, field, width, opts = {}) {
	const range = opts.range ?? [0, width]
	const allValues = datasets.flatMap((d) => d.map((r) => r[field]))
	const forced = opts.band || opts.type === 'band' ? 'band' : opts.type === 'continuous' ? 'continuous' : null
	// Empty data degrades to a zero-extent linear scale (SparkState's contract), not an empty band.
	const noValues = allValues.every((v) => v === null || v === undefined)
	const isNumeric =
		forced === 'continuous' || (forced === null && (noValues || isContinuousValues(allValues)))

	if (opts.domain) {
		const domainIsNumeric = opts.domain.every((v) => typeof v === 'number')
		const continuous =
			forced === 'continuous' ||
			(forced === null && (domainIsNumeric || isContinuousValues(allValues)))
		if (continuous) {
			const s = scaleLinear().domain(opts.domain).range(range)
			// nice() rounds the domain to pretty numbers — wrong for a synthetic position axis
			// (a bar-race rank) whose domain is deliberately padded (e.g. [-0.5, N-0.5]).
			return opts.nice === false ? s : s.nice()
		}
		return bandScale(opts.domain, range, opts.padding)
	}

	if (isNumeric) {
		const numericValues = allValues.filter((v) => v !== null && v !== undefined).map(Number)
		const [minVal, maxVal] = extent(numericValues)
		const domainMin = (opts.includeZero ?? false) ? 0 : (minVal ?? 0)
		const s = scaleLinear().domain([domainMin, maxVal ?? 0]).range(range)
		// Same opts.nice escape hatch as the opts.domain branch above (e.g. a spark's x-axis,
		// which must span the full width edge-to-edge, not stop short at a rounded tick).
		return opts.nice === false ? s : s.nice()
	}

	return bandScale(allValues, range, opts.padding)
}

export function buildUnifiedYScale(datasets, field, height, opts = {}) {
	const yrange = opts.range ?? [height, 0]
	const rawValues = datasets
		.flatMap((d) => d.map((r) => r[field]))
		.filter((v) => v !== null && v !== undefined)
	const forced = opts.band || opts.type === 'band' ? 'band' : opts.type === 'continuous' ? 'continuous' : null

	if (forced === 'band') {
		return bandScale(opts.domain ?? rawValues, yrange, opts.padding)
	}

	if (opts.domain) {
		const s = scaleLinear().domain(opts.domain).range(yrange)
		// nice() pads the domain outward to round numbers — wrong for a caller (e.g. a spark)
		// whose domain is already the exact value it wants rendered edge-to-edge.
		return opts.nice === false ? s : s.nice()
	}

	const isNumeric = forced === 'continuous' || isContinuousValues(rawValues)
	if (!isNumeric) {
		// Categorical y-axis (e.g. horizontal bar chart) — use scaleBand. Raw values, so a
		// numeric-looking string category ("06") keeps its own label in the domain (#229).
		return bandScale(rawValues, yrange, opts.padding)
	}
	const numericValues = rawValues.map(Number)
	const [minVal, maxVal] = extent(numericValues)
	const domainMin = (opts.includeZero ?? true) ? 0 : (minVal ?? 0)
	return scaleLinear()
		.domain([domainMin, maxVal ?? 0])
		.range(yrange)
		.nice()
}

export function inferColorScaleType(data, field, spec = {}) {
	if (spec.colorScale) return spec.colorScale
	if (spec.colorMidpoint !== undefined) return 'diverging'
	const type = inferFieldType(data, field)
	return type === 'continuous' ? 'sequential' : 'categorical'
}
