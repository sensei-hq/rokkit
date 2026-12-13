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
