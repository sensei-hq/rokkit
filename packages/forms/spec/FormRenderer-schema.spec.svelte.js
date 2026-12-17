import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { cleanup, render } from '@testing-library/svelte'
import FormRenderer from '../src/FormRenderer.svelte'

/* The supported schema shape is a JSON-Schema object ({ type:'object', properties, required }):
 * findAttributeByPath walks `properties`, requiredProps reads the parent's `required` list.
 * Array/flat shapes cannot merge — buildElements falls back to plain text inputs. That
 * fallback must be LOUD about its cause, not a cryptic "Failed to build elements". */
describe('FormRenderer — unsupported schema shapes warn loudly (#245)', () => {
	beforeEach(() => cleanup())
	afterEach(() => vi.restoreAllMocks())

	const layout = { type: 'vertical', elements: [{ scope: '#/goal' }] }

	function renderWithSchema(schema) {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
		const props = $state({ data: { goal: '' }, schema, layout })
		const { container } = render(FormRenderer, { props })
		const messages = warn.mock.calls.map((c) => c.map(String).join(' ')).join('\n')
		return { container, messages }
	}

	it('array schema warns with the expected shape and still renders the field (plain fallback)', () => {
		const schema = [{ key: 'goal', label: 'Goal', type: 'textarea', props: { required: true } }]
		const { container, messages } = renderWithSchema(schema)
		expect(messages).toMatch(/Unsupported schema/)
		expect(messages).toMatch(/properties/)
		expect(container.querySelector('[data-field-root]')).toBeTruthy()
	})

	it('flat schema without properties warns', () => {
		const { messages } = renderWithSchema({ goal: { type: 'string' } })
		expect(messages).toMatch(/Unsupported schema/)
	})

	it('JSON-Schema object does not warn', () => {
		const schema = {
			type: 'object',
			required: ['goal'],
			properties: { goal: { type: 'string', props: { 'x-multiline': true } } }
		}
		const { messages } = renderWithSchema(schema)
		expect(messages).not.toMatch(/Unsupported schema/)
	})

	it('empty object and null (derive from data) do not warn', () => {
		expect(renderWithSchema({}).messages).not.toMatch(/Unsupported schema/)
		expect(renderWithSchema(null).messages).not.toMatch(/Unsupported schema/)
	})
})
