/**
 * Type-level pin for the supported schema shape (#245), checked by `tsc -p tsconfig.spec.json`
 * via the package `check:types` script. Runtime behaviour (warn + fallback) is pinned in
 * FormRenderer-schema.spec.svelte.js.
 *
 * The supported shape is a JSON-Schema object: `properties` is required, the parent's
 * `required` list names required fields, and multiline is `type: 'string'` +
 * `props['x-multiline']` — never an input-type name.
 */
import type { FormSchema } from '../src/lib/schema-types.js'

const objectSchema: FormSchema = {
	type: 'object',
	required: ['name'],
	properties: {
		name: { type: 'string' },
		bio: { type: 'string', props: { 'x-multiline': true, rows: 3 } },
		goal: { type: 'textarea' }
	}
}

// Pass null to derive the schema from the data — the supported alternative to {}.
const derivedSchema: FormSchema | null = null

// @ts-expect-error — array (field-descriptor list) schemas are not supported
const arraySchema: FormSchema = [{ key: 'goal', label: 'Goal', type: 'textarea' }]

// @ts-expect-error — flat { field: {...} } schemas are not supported; use properties
const flatSchema: FormSchema = { goal: { type: 'string' } }

// @ts-expect-error — properties is required; pass null to derive from data
const emptySchema: FormSchema = {}

export { objectSchema, derivedSchema, arraySchema, flatSchema, emptySchema }
