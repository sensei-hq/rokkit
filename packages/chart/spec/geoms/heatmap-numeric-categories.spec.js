import { describe, it, expect, afterEach } from 'vitest'
import { render, cleanup } from '@testing-library/svelte'
import Plot from '../../src/Plot.svelte'

/**
 * #229 — numeric-looking STRING categories ("06", "09", "12") are categories, not numbers.
 * They must get band scales, so heatmap cells have a real width and the axis shows the
 * labels themselves instead of generated numeric ticks.
 */

afterEach(() => cleanup())

const HOUR_ROWS = ['06', '09', '12', '15'].flatMap((hour) =>
	['Mon', 'Tue'].map((day, i) => ({ hour, day, n: i + 1 }))
)

function cells(container) {
	return [...container.querySelectorAll('[data-plot-element="cell"]')]
}

describe('heatmap with numeric-string categories (#229)', () => {
	it('draws every cell with a positive width and height, and labels the axis with the strings', () => {
		const { container } = render(Plot, {
			props: {
				spec: { data: HOUR_ROWS, x: 'hour', y: 'day', fill: 'n', geoms: [{ type: 'heatmap' }] },
				width: 400,
				height: 300,
				animate: false
			}
		})
		const drawn = cells(container)
		expect(drawn.length).toBe(HOUR_ROWS.length)
		for (const cell of drawn) {
			expect(Number(cell.getAttribute('width'))).toBeGreaterThan(0)
			expect(Number(cell.getAttribute('height'))).toBeGreaterThan(0)
		}
		expect(container.textContent).toContain('06')
		expect(container.textContent).toContain('15')
	})

	it('bands both axes for a numeric heatmap too — a cell needs a bandwidth on x and y', () => {
		const rows = [6, 9, 12].flatMap((hour) =>
			[1, 2].map((day) => ({ hour, day, n: hour + day }))
		)
		const { container } = render(Plot, {
			props: {
				spec: { data: rows, x: 'hour', y: 'day', fill: 'n', geoms: [{ type: 'heatmap' }] },
				width: 400,
				height: 300,
				animate: false
			}
		})
		const drawn = cells(container)
		expect(drawn.length).toBe(rows.length)
		for (const cell of drawn) {
			expect(Number(cell.getAttribute('width'))).toBeGreaterThan(0)
			expect(Number(cell.getAttribute('height'))).toBeGreaterThan(0)
		}
	})

	it('still bands the heatmap x axis when the spec asks for a continuous xType', () => {
		const { container } = render(Plot, {
			props: {
				spec: {
					data: HOUR_ROWS,
					x: 'hour',
					y: 'day',
					fill: 'n',
					xType: 'continuous',
					geoms: [{ type: 'heatmap' }]
				},
				width: 400,
				height: 300,
				animate: false
			}
		})
		for (const cell of cells(container)) {
			expect(Number(cell.getAttribute('width'))).toBeGreaterThan(0)
		}
	})

	it('honours xType "continuous" for a line over numeric-string x values (the escape hatch)', () => {
		const rows = [
			{ hour: '06', n: 3 },
			{ hour: '09', n: 5 },
			{ hour: '12', n: 4 }
		]
		const { container } = render(Plot, {
			props: {
				spec: { data: rows, x: 'hour', y: 'n', xType: 'continuous', geoms: [{ type: 'line' }] },
				width: 400,
				height: 300,
				animate: false
			}
		})
		expect(container.querySelector('[data-plot-geom="line"]')).toBeTruthy()
	})
})
