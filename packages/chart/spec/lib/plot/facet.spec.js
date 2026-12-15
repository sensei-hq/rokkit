import { describe, it, expect } from 'vitest'
import { splitByField, getFacetDomains } from '../../../src/lib/plot/facet.js'
import mpg from '../../fixtures/mpg.json'

describe('splitByField', () => {
	it('splits data into one group per distinct field value', () => {
		const panels = splitByField(mpg, 'drv')
		const drvValues = [...new Set(mpg.map((d) => d.drv))]
		expect(panels.size).toBe(drvValues.length)
		for (const val of drvValues) {
			expect(panels.has(val)).toBe(true)
		}
	})

	it('each panel contains only rows matching its facet value', () => {
		const panels = splitByField(mpg, 'drv')
		for (const [key, rows] of panels.entries()) {
			expect(rows.every((r) => r.drv === key)).toBe(true)
		}
	})

	it('all rows are accounted for across panels', () => {
		const panels = splitByField(mpg, 'drv')
		const total = [...panels.values()].reduce((sum, rows) => sum + rows.length, 0)
		expect(total).toBe(mpg.length)
	})

	it('returns panels in insertion (data) order of first occurrence', () => {
		const data = [
			{ region: 'b', v: 1 },
			{ region: 'a', v: 2 },
			{ region: 'b', v: 3 }
		]
		const panels = splitByField(data, 'region')
		const keys = [...panels.keys()]
		expect(keys[0]).toBe('b')
		expect(keys[1]).toBe('a')
	})
})

describe('getFacetDomains', () => {
	it('fixed mode: returns the same x/y domain for all panels', () => {
		const panels = splitByField(mpg, 'drv')
		const domains = getFacetDomains(panels, { x: 'displ', y: 'hwy' }, 'fixed')
		const domainValues = [...domains.values()]
		// All panels share the same x domain (full data range)
		const xDomains = domainValues.map((d) => d.xDomain)
		expect(xDomains.every((d) => JSON.stringify(d) === JSON.stringify(xDomains[0]))).toBe(true)
	})

	it('free mode: each panel has its own domain derived from its data', () => {
		const panels = splitByField(mpg, 'drv')
		const domains = getFacetDomains(panels, { x: 'displ', y: 'hwy' }, 'free')
		const domainValues = [...domains.values()]
		// Panels with different data ranges should have different domains
		// (may not always differ, but structure must be per-panel)
		expect(domainValues).toHaveLength(panels.size)
		for (const d of domainValues) {
			expect(d).toHaveProperty('xDomain')
			expect(d).toHaveProperty('yDomain')
		}
	})

	it('fixed mode: x domain spans all panels combined', () => {
		const panels = splitByField(mpg, 'drv')
		const domains = getFacetDomains(panels, { x: 'displ', y: 'hwy' }, 'fixed')
		const globalXMax = Math.max(...mpg.map((d) => d.displ))
		const globalXMin = Math.min(...mpg.map((d) => d.displ))
		const anyDomain = [...domains.values()][0].xDomain
		// x domain for a numeric field: [min, max] across all rows
		expect(anyDomain[1]).toBeCloseTo(globalXMax, 5)
		expect(anyDomain[0]).toBeCloseTo(globalXMin, 5)
	})

	it('categorical x field: fixed domain is union of all categories', () => {
		const panels = splitByField(mpg, 'drv')
		const domains = getFacetDomains(panels, { x: 'class', y: 'hwy' }, 'fixed')
		const allClasses = [...new Set(mpg.map((d) => d.class))]
		const anyXDomain = [...domains.values()][0].xDomain
		expect(anyXDomain).toEqual(expect.arrayContaining(allClasses))
	})
})

describe('getFacetDomains — zero baseline for baseline-drawn geoms (#230)', () => {
	const sales = [
		{ region: 'North', quarter: 'Q1', sales: 40 },
		{ region: 'North', quarter: 'Q2', sales: 55 },
		{ region: 'South', quarter: 'Q1', sales: 70 },
		{ region: 'South', quarter: 'Q2', sales: 90 }
	]

	it('without the opt-in the y domain is the plain extent (unchanged contract)', () => {
		const domains = getFacetDomains(
			splitByField(sales, 'region'),
			{ x: 'quarter', y: 'sales' },
			'fixed'
		)
		expect(domains.get('North').yDomain).toEqual([40, 90])
	})

	it('fixed + includeZeroY extends the shared domain to 0, so the smallest bar has height', () => {
		const domains = getFacetDomains(
			splitByField(sales, 'region'),
			{ x: 'quarter', y: 'sales' },
			'fixed',
			{
				includeZeroY: true
			}
		)
		expect(domains.get('North').yDomain).toEqual([0, 90])
		expect(domains.get('South').yDomain).toEqual([0, 90])
	})

	it('free_y + includeZeroY extends each panel domain to 0', () => {
		const domains = getFacetDomains(
			splitByField(sales, 'region'),
			{ x: 'quarter', y: 'sales' },
			'free_y',
			{
				includeZeroY: true
			}
		)
		expect(domains.get('North').yDomain).toEqual([0, 55])
		expect(domains.get('South').yDomain).toEqual([0, 90])
	})

	it('extends upward to 0 when every value is negative (bars hang from zero)', () => {
		const loss = sales.map((d) => ({ ...d, sales: -d.sales }))
		const domains = getFacetDomains(
			splitByField(loss, 'region'),
			{ x: 'quarter', y: 'sales' },
			'fixed',
			{
				includeZeroY: true
			}
		)
		expect(domains.get('North').yDomain).toEqual([-90, 0])
	})

	it('leaves an empty extent untouched instead of inventing a domain', () => {
		const panels = splitByField([{ region: 'North', quarter: 'Q1' }], 'region')
		const domains = getFacetDomains(panels, { x: 'quarter', y: 'sales' }, 'fixed', {
			includeZeroY: true
		})
		expect(domains.get('North').yDomain).toEqual([undefined, undefined])
	})
})

describe('getFacetDomains — free categorical x', () => {
	it('gives each panel only its own categories when x is free and categorical', () => {
		// The categorical + free-x combination is a distinct branch: a numeric free-x
		// uses extent(), and a fixed categorical x uses the global category list.
		// Here each panel must narrow to the categories it actually contains.
		const panels = new Map([
			[
				'p1',
				[
					{ cat: 'a', v: 1 },
					{ cat: 'b', v: 2 }
				]
			],
			['p2', [{ cat: 'c', v: 3 }]]
		])

		const domains = getFacetDomains(panels, { x: 'cat', y: 'v' }, 'free')

		expect(domains.get('p1').xDomain).toEqual(['a', 'b'])
		expect(domains.get('p2').xDomain).toEqual(['c'])
	})

	it('keeps the global category list when x is fixed', () => {
		const panels = new Map([
			['p1', [{ cat: 'a', v: 1 }]],
			['p2', [{ cat: 'c', v: 3 }]]
		])

		const domains = getFacetDomains(panels, { x: 'cat', y: 'v' }, 'fixed')

		expect(domains.get('p1').xDomain).toEqual(['a', 'c'])
	})
})

describe('getFacetDomains — stacked bars (#237)', () => {
	const rows = [
		{ quay: 'N', month: 'Jan', kind: 'bulk', ships: 2 },
		{ quay: 'N', month: 'Jan', kind: 'box', ships: 3 },
		{ quay: 'S', month: 'Jan', kind: 'bulk', ships: 6 },
		{ quay: 'S', month: 'Jan', kind: 'box', ships: 7 }
	]
	const panels = splitByField(rows, 'quay')
	const stack = { channels: { x: 'month', y: 'ships', fill: 'kind' }, position: 'stack' }

	it('a fixed y domain reaches the tallest panel’s stack total, not the sum across panels', () => {
		const domains = getFacetDomains(panels, { x: 'month', y: 'ships' }, 'fixed', { stack })

		expect(domains.get('N').yDomain).toEqual([0, 13])
		expect(domains.get('S').yDomain).toEqual([0, 13])
	})

	it('a free y domain reaches each panel’s own stack total', () => {
		const domains = getFacetDomains(panels, { x: 'month', y: 'ships' }, 'free_y', { stack })

		expect(domains.get('N').yDomain).toEqual([0, 5])
		expect(domains.get('S').yDomain).toEqual([0, 13])
	})

	it('a 100% stack spans 0 to 1', () => {
		const fill = { ...stack, position: 'fill' }
		const domains = getFacetDomains(panels, { x: 'month', y: 'ships' }, 'fixed', { stack: fill })

		expect(domains.get('N').yDomain).toEqual([0, 1])
	})

	it('a stack over panels with no values keeps the empty extent', () => {
		const blank = splitByField([{ quay: 'N', month: 'Jan', kind: 'bulk', ships: 'n/a' }], 'quay')
		const domains = getFacetDomains(blank, { x: 'month', y: 'ships' }, 'fixed', {
			stack: { channels: { x: 'month' }, position: 'stack' }
		})

		expect(domains.get('N').yDomain).toEqual([undefined, undefined])
	})

	it('an xType of band keeps numeric x values as categories', () => {
		const years = splitByField(
			[
				{ t: 'A', year: 2022, v: 1 },
				{ t: 'A', year: 2024, v: 2 },
				{ t: 'A', year: 2023, v: 3 }
			],
			't'
		)
		const domains = getFacetDomains(years, { x: 'year', y: 'v' }, 'fixed', { xType: 'band' })

		expect(domains.get('A').xDomain).toEqual([2022, 2024, 2023])
	})
})
