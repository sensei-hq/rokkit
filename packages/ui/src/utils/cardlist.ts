/**
 * Data helpers for CardList — pure field accessors over raw items (the component
 * keeps no ProxyTree: card DOM nests headers/bodies, so the flat-view stack does
 * not apply). Field semantics mirror the relay prototype CardList was ported from.
 */

import { defaultCardListFields, type CardListFields } from '../types/cardlist.js'

function resolveFields(fields?: Partial<CardListFields>): CardListFields {
	return { ...defaultCardListFields, ...fields }
}

function read(item: unknown, key: string): unknown {
	if (item !== null && typeof item === 'object') {
		return (item as Record<string, unknown>)[key]
	}
	return undefined
}

/** Display text for an item (label field, falling back to the value, then the item itself). */
export function labelOf(item: unknown, fields?: Partial<CardListFields>): string {
	const f = resolveFields(fields)
	const label = read(item, f.label)
	if (typeof label === 'string' && label) return label
	const value = valueOf(item, fields)
	return value === undefined || value === null ? String(item ?? '') : String(value)
}

/** Selection identity for an item (value field, falling back to the raw item — primitive-safe). */
export function valueOf(item: unknown, fields?: Partial<CardListFields>): unknown {
	const f = resolveFields(fields)
	const value = read(item, f.value)
	return value === undefined ? item : value
}

/** Badge text for an item, when the badge field is present. */
export function badgeOf(item: unknown, fields?: Partial<CardListFields>): string | undefined {
	const f = resolveFields(fields)
	const badge = read(item, f.badge)
	return badge === undefined || badge === null ? undefined : String(badge)
}

/** Child items of a group (empty for leaves and malformed children). */
export function childrenOf(item: unknown, fields?: Partial<CardListFields>): unknown[] {
	const f = resolveFields(fields)
	const children = read(item, f.children)
	return Array.isArray(children) ? children : []
}

/** Whether an item is a group (carries a children array, even an empty one). */
export function isGroupOf(item: unknown, fields?: Partial<CardListFields>): boolean {
	const f = resolveFields(fields)
	return Array.isArray(read(item, f.children))
}

/**
 * Groups expanded for a bound value (List collapsible semantics): the group
 * containing the value, or the group itself when the value is a group.
 * Empty when nothing matches.
 */
export function expandedForValue(
	items: readonly unknown[],
	value: unknown,
	fields?: Partial<CardListFields>
): Set<string> {
	const out = new Set<string>()
	if (value === undefined || value === null || value === '') return out
	for (const item of items) {
		const key = String(valueOf(item, fields))
		if (valueOf(item, fields) === value) {
			out.add(key)
			break
		}
		if (childrenOf(item, fields).some((child) => valueOf(child, fields) === value)) {
			out.add(key)
			break
		}
	}
	return out
}

/** Collapse/expand one group key; returns a new set (input untouched). */
export function toggleExpanded(expanded: ReadonlySet<string>, key: string): Set<string> {
	const next = new Set(expanded)
	if (next.has(key)) next.delete(key)
	else next.add(key)
	return next
}
