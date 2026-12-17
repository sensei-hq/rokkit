/**
 * The supported schema shape: a JSON-Schema object ({ type, properties, required }) —
 * see lib/schema-types.ts. Array/flat schemas are compile errors here by design (#245).
 *
 * @typedef {import('./lib/schema-types.js').FormSchema} FormSchema
 * @typedef {import('./lib/schema-types.js').FormFieldSchema} FormFieldSchema
 */

export { FormBuilder } from './lib/builder.svelte.js'
export { createLookup, createLookupManager, clearLookupCache } from './lib/lookup.svelte.js'
export { validateField, validateAll, createMessage, patterns } from './lib/validation.js'
export { defaultRenderers, resolveRenderer } from './lib/renderers.js'

// Schema and layout utilities
export { getSchemaWithLayout, findAttributeByPath } from './lib/fields.js'
export { deriveSchemaFromValue } from './lib/schema.js'
export { deriveLayoutFromValue } from './lib/layout.js'

// Enhanced Input Components
export { default as FormRenderer } from './FormRenderer.svelte'
export { default as Input } from './Input.svelte'
export { default as InputField } from './InputField.svelte'
export { default as InfoField } from './InfoField.svelte'
export { default as StatusList } from './StatusList.svelte'
export { default as StepIndicator } from './StepIndicator.svelte'

// Display Components
export * from './display'

export * from './input'
