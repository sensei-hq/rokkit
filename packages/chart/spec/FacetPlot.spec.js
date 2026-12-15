import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/svelte'
import FacetPlot from '../src/FacetPlot.svelte'
import mpg from './fixtures/mpg.json'

describe('FacetPlot', () => {
	const defaultProps = {
		data: mpg,
		facet: { by: 'drv', cols: 3 },
		x: 'class',
		y: 'hwy',
		width: 900,
		height: 300
	}

	it('renders without crashing', () => {
		expect(() => render(FacetPlot, { props: defaultProps })).not.toThrow()
	})

	it('renders one panel per distinct facet value', () => {
		const { container } = render(FacetPlot, { props: defaultProps })
		const panels = container.querySelectorAll('[data-facet-panel]')
		const expectedCount = new Set(mpg.map((d) => d.drv)).size
		expect(panels.length).toBe(expectedCount)
	})

	it('renders a panel title for each facet value', () => {
		const { container } = render(FacetPlot, { props: defaultProps })
		const titles = container.querySelectorAll('[data-facet-title]')
		expect(titles.length).toBeGreaterThan(0)
	})

	it('draws every bar with a positive height — the y domain includes zero (#230)', () => {
		const data = [
			{ region: 'North', quarter: 'Q1', sales: 40 },
			{ region: 'North', quarter: 'Q2', sales: 55 },
			{ region: 'South', quarter: 'Q1', sales: 70 },
			{ region: 'South', quarter: 'Q2', sales: 90 }
		]
		const { container } = render(FacetPlot, {
			props: {
				data,
				facet: { by: 'region' },
				x: 'quarter',
				y: 'sales',
				geoms: [{ type: 'bar' }],
				width: 600,
				height: 300
			}
		})
		const bars = [...container.querySelectorAll('[data-plot-element="bar"]')]
		expect(bars.length).toBe(data.length)
		for (const bar of bars) {
			expect(Number(bar.getAttribute('height'))).toBeGreaterThan(0)
		}
	})

	it('renders data-facet-grid container', () => {
		const { container } = render(FacetPlot, { props: defaultProps })
		expect(container.querySelector('[data-facet-grid]')).toBeTruthy()
	})
})

describe('FacetPlot — the full PlotChart spec reaches every panel (#237)', () => {
	const rows = ['North', 'South'].flatMap((quay) =>
		['Jan', 'Feb'].flatMap((month) =>
			['bulk', 'box'].map((kind, k) => ({
				quay,
				month,
				kind,
				ships: 2 + k + (quay === 'South' ? 4 : 0)
			}))
		)
	)
	const spec = {
		data: rows,
		facet: { by: 'quay', cols: 2 },
		x: 'month',
		y: 'ships',
		fill: 'kind',
		stack: true,
		geoms: [{ type: 'bar' }]
	}
	const bars = (container) =>
		[...container.querySelectorAll('[data-facet-panel]')].map((panel) =>
			[...panel.querySelectorAll('[data-plot-element="bar"]')].map((bar) => ({
				x: Number(bar.getAttribute('x')),
				y: Number(bar.getAttribute('y')),
				width: Number(bar.getAttribute('width')),
				height: Number(bar.getAttribute('height'))
			}))
		)

	it('takes its facet, channels and geoms from a spec, as PlotChart does', () => {
		const { container } = render(FacetPlot, { props: { spec, width: 600, height: 300 } })

		expect(container.querySelectorAll('[data-facet-panel]')).toHaveLength(2)
		expect(bars(container).flat()).toHaveLength(rows.length)
	})

	it('stacks a stacked spec in every panel: each month is one column, segments one on another', () => {
		const { container } = render(FacetPlot, { props: { spec, width: 600, height: 300 } })

		for (const panel of bars(container)) {
			const columns = Map.groupBy(panel, (bar) => bar.x)
			expect(columns.size).toBe(2)
			for (const segments of columns.values()) {
				const [lower, upper] = segments.toSorted((a, b) => b.y - a.y)
				expect(upper.y + upper.height).toBeCloseTo(lower.y, 5)
			}
		}
	})

	it('scales a stacked spec to the largest stack total, so every stack stays inside its panel', () => {
		const { container } = render(FacetPlot, { props: { spec, width: 600, height: 300 } })

		for (const bar of bars(container).flat()) expect(bar.y).toBeGreaterThanOrEqual(0)
		// South's stacks (6 + 7 = 13) are the tallest: they reach the top of the plot area
		const south = bars(container)[1]
		const tops = Math.min(...south.map((bar) => bar.y))
		const north = bars(container)[0]
		expect(Math.min(...north.map((bar) => bar.y))).toBeGreaterThan(tops)
	})

	it('forwards axes, so a panel can be drawn without them', () => {
		const { container } = render(FacetPlot, {
			props: {
				data: rows,
				facet: { by: 'quay' },
				x: 'month',
				y: 'ships',
				axes: false,
				width: 600,
				height: 300
			}
		})

		expect(container.querySelector('[data-plot-axis]')).toBeNull()
	})

	it('honours the spec’s xType: numeric years as categories give every panel band-width bars', () => {
		const years = ['A', 'B'].flatMap((team) =>
			[2022, 2023, 2024].map((year, i) => ({ team, year, wins: 3 + i }))
		)
		const { container } = render(FacetPlot, {
			props: {
				spec: {
					data: years,
					facet: { by: 'team' },
					x: 'year',
					y: 'wins',
					xType: 'band',
					geoms: [{ type: 'bar' }]
				},
				width: 600,
				height: 300
			}
		})

		for (const panel of bars(container)) {
			expect(panel).toHaveLength(3)
			expect(new Set(panel.map((bar) => bar.x)).size).toBe(3)
			for (const bar of panel) expect(bar.width).toBeGreaterThan(0)
		}
	})
})
