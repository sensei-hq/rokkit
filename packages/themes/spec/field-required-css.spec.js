/* Required fields must LOOK required. InputField sets `data-field-required` on the field
 * root, but no stylesheet drew anything for it — required and optional fields were
 * indistinguishable except by app-local workaround CSS. The marker is the label's
 * ::after asterisk in the danger token (the zen-sumi error colour: border-danger /
 * text-danger), living in base so every theme gets it. */
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const read = (p) =>
	readFileSync(join(process.cwd(), 'packages/themes/src', p), 'utf-8').replace(
		/\/\*[\s\S]*?\*\//g,
		''
	)

/** Declaration block of the rule whose selector carries `data-field-required` + label::after. */
const requiredMarkerRule = (css) =>
	css
		.split('}')
		.map((r) => r.split('{'))
		.find(
			([sel]) =>
				sel?.includes('[data-field-required]') &&
				sel.includes('[data-field]') &&
				sel.includes('label::after')
		)?.[1]

describe('required field marker — data-field-required draws an asterisk', () => {
	const base = read('base/input.css')
	const rule = requiredMarkerRule(base)

	it('base input.css has a label::after rule scoped to required fields', () => {
		expect(rule, 'a [data-field-required] … [data-field] > label::after rule').toBeDefined()
	})

	it("draws an asterisk", () => {
		expect(rule).toMatch(/content:\s*['"]\*['"]/)
	})

	it('colours the marker with the danger token (zen-sumi error colour)', () => {
		expect(rule).toMatch(/color:\s*var\(--danger\)/)
	})

	it('zen-sumi error styling uses the same danger token the marker borrows', () => {
		const zen = read('zen-sumi/input.css')
		expect(zen).toContain('[data-field-state=\'fail\']')
		expect(zen).toMatch(/border-danger|text-danger/)
	})
})
