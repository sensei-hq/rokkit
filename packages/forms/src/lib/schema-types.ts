/**
 * The schema shape @rokkit/forms actually merges.
 *
 * A JSON-Schema OBJECT: `findAttributeByPath` walks `properties` by scope, the parent
 * object's `required` list (or a field's own `required: true`) marks fields required,
 * and a multiline string is `type: 'string'` with `props['x-multiline']: true`
 * (`stringInputType`), never an input-type name like `'textarea'`.
 *
 * `properties` is required: pass `null` to derive the schema from the data instead of
 * an empty object. Array (field-descriptor list) and flat (`{ field: {...} }`) schemas
 * are NOT supported — they cannot merge, so every field falls back to a plain text
 * input; `FormDefinition` warns loudly when one is set (#245).
 */

export interface FormFieldSchema {
	type?: string
	label?: string
	title?: string
	description?: string
	format?: string
	enum?: unknown[]
	options?: unknown[]
	items?: FormFieldSchema
	properties?: Record<string, FormFieldSchema>
	/** `true` on the field itself, or the field's key listed on its parent object */
	required?: boolean | string[]
	min?: number
	max?: number
	minLength?: number
	maxLength?: number
	pattern?: string
	readonly?: boolean
	props?: Record<string, unknown> & {
		/** Multiline string rendering (`type: 'string'` only) */
		'x-multiline'?: boolean
	}
	[key: string]: unknown
}

export interface FormSchema {
	type?: string
	/** Field schemas by name — the map every scope lookup walks */
	properties: Record<string, FormFieldSchema>
	/** Names of required fields at this level */
	required?: string[]
	[key: string]: unknown
}
