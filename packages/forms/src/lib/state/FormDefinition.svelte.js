import { deriveSchemaFromValue, schemaAt } from '../schema.js'
import { deriveLayoutFromValue, deriveLayoutFromSchema } from '../layout.js'
import { getSchemaWithLayout } from '../fields.js'

/** A non-null object. */
const isObject = (value) => Boolean(value) && typeof value === 'object'

/**
 * The supported schema shape is a JSON-Schema object (`{ type, properties, required }`) —
 * `findAttributeByPath` walks `properties`. Null (derive from data), empty objects, and
 * typeless-but-propertyless degenerates like `{ type: 'object' }` pass silently; an array,
 * a flat `{ field: {...} }` map, or a non-object cannot merge and would degrade every
 * field to a plain text input, so say so with the expected shape named (#245).
 */
function isSupportedSchemaShape(value) {
	if (value === null || value === undefined) return true
	if (!isObject(value) || Array.isArray(value)) return false
	return Object.keys(value).length === 0 || 'properties' in value || 'type' in value
}

function warnUnsupportedSchema(value) {
	if (isSupportedSchemaShape(value)) return
	const received = Array.isArray(value) ? 'array' : typeof value
	// eslint-disable-next-line no-console -- a dev warning is the point (#245)
	console.warn(
		`[@rokkit/forms] Unsupported schema (${received}): expected a JSON-Schema object ` +
			`({ type: 'object', properties: { ... }, required: [...] }) or null to derive from data. ` +
			`Array/flat schemas cannot merge — every field falls back to a plain text input and ` +
			`required/placeholder/options are dropped. Convert field descriptors to a properties ` +
			`object keyed by name (multiline: type 'string' with props { 'x-multiline': true }).`
	)
}

const hasFields = (schema) =>
	isObject(schema) && isObject(schema.properties) && Object.keys(schema.properties).length > 0

const hasElements = (layout) =>
	Boolean(layout && Array.isArray(layout.elements) && layout.elements.length > 0)

/**
 * What the form IS: its schema (the fields and their rules) and its layout (how they are
 * arranged), each derivable from the other or from the data.
 *
 * The setters carry the derivation rules, so a caller can set either at any time:
 * - a schema set explicitly is the source of truth for which fields exist — a layout that was
 *   only ever derived (perhaps from empty data) is re-derived from it; an explicit, non-empty
 *   layout is kept;
 * - a null schema derives from the current data;
 * - a null layout derives from the schema when it declares fields — so declared fields render
 *   even when the data starts as `{}`, the norm for LLM-generated and reset forms — else from
 *   the data.
 */
export class FormDefinition {
	#values
	#schema = $state({})
	#layout = $state({})

	/**
	 * @param {import('./FormValues.svelte.js').FormValues} values
	 * @param {import('../schema-types.js').FormSchema|null} schema
	 * @param {Object|null} layout
	 */
	constructor(values, schema, layout) {
		this.#values = values
		this.schema = schema
		this.layout = layout
	}

	get schema() {
		return this.#schema
	}
	set schema(value) {
		warnUnsupportedSchema(value)
		this.#schema = value ?? deriveSchemaFromValue(this.#values.data)
		if (!hasElements(this.#layout)) this.#layout = deriveLayoutFromSchema(this.#schema)
	}

	get layout() {
		return this.#layout
	}
	set layout(value) {
		if (value) {
			this.#layout = value
			return
		}
		this.#layout = hasFields(this.#schema)
			? deriveLayoutFromSchema(this.#schema)
			: deriveLayoutFromValue(this.#values.data)
	}

	/** Schema merged with the layout's scoped elements. */
	get combined() {
		const elements = (this.#layout?.elements ?? []).filter((el) => el.scope)
		return getSchemaWithLayout(this.#schema, { ...this.#layout, elements })
	}

	/** The schema of one field by slash path, or null — see `schemaAt`. */
	fieldSchema(path) {
		return schemaAt(this.#schema, path)
	}

	/** A field's display label: its layout element's label, then title, then the path itself. */
	fieldLabel(path) {
		const el = this.#layout?.elements?.find((e) => e.scope === `#/${path}`)
		return el?.label || (el?.title ?? path)
	}
}
