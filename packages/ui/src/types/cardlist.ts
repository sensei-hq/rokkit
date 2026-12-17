/**
 * CardList Component Types
 *
 * A collapsible, grouped card list with List-shaped semantics (`items` / `fields` /
 * `bind:value` / `collapsible` / `onselect`). Field defaults differ from List's
 * (`label` here is the display text; List reads `text` through ProxyItem) because
 * CardList's data contract is the relay prototype's — `{ label, value, badge, children }`
 * — remappable via `fields`. Snippets receive the raw item, not a ProxyItem.
 */

import type { Snippet } from 'svelte'
import type { ListStateIcons } from './list.js'

// =============================================================================
// Field Mapping Types
// =============================================================================

/**
 * Field mapping configuration for card-list data.
 */
export interface CardListFields {
	/** Field for display text — default: 'label' (falls back to the value, then the item) */
	label: string

	/** Field for selection identity — default: 'value' (falls back to the raw item) */
	value: string

	/** Field for badge content on group headers — default: 'badge' */
	badge: string

	/** Field for a group's child items — default: 'children' */
	children: string
}

/**
 * Default field mapping values (`Partial<CardListFields>` props merge over these).
 */
export const defaultCardListFields: CardListFields = {
	label: 'label',
	value: 'value',
	badge: 'badge',
	children: 'children'
}

// =============================================================================
// Item + Props Types
// =============================================================================

/** A card-list item as snippets receive it: the raw data object, fields and all. */
export type CardListItem = Record<string, unknown>

/**
 * Props for the CardList component. `CardList.svelte` annotates its own `$props()`
 * with this interface, so the two cannot drift.
 */
export interface CardListProps {
	/** Array of items and groups (a group carries a `children` array) */
	items?: unknown[]

	/** Field mapping overrides (merged over {@link defaultCardListFields}) */
	fields?: Partial<CardListFields>

	/** Selected value (bindable) — matched against each item's value field */
	value?: unknown

	/**
	 * Whether groups can be collapsed. Default `true` — the point of the component;
	 * `false` pins every group open as fixed section headers (no toggle rendered).
	 */
	collapsible?: boolean

	/** Accessible name for the list (role="group" aria-label) */
	label?: string

	/** Expand/collapse chevron icons (defaults to the accordion state icons) */
	icons?: ListStateIcons

	/** Called with the selected value and the raw item on every activation */
	onselect?: (value: unknown, item: unknown) => void

	/** Replaces a group header's label + badge */
	groupContent?: Snippet<[CardListItem]>

	/** Replaces a leaf row's content */
	itemContent?: Snippet<[CardListItem]>

	/** Extra controls in a group header, beside (never inside) the toggle button */
	groupActions?: Snippet<[CardListItem]>

	/** Additional CSS classes */
	class?: string
}
