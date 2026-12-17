import { describe, expect, it } from 'vitest'
import {
	badgeOf,
	childrenOf,
	expandedForValue,
	isGroupOf,
	labelOf,
	toggleExpanded,
	valueOf
} from '../src/utils/cardlist.js'

const groups = [
	{
		label: 'story-smith',
		value: 'story-smith',
		badge: '13',
		children: [
			{ label: 'booksmith', value: 'story-smith/booksmith' },
			{ label: 'magpie', value: 'story-smith/magpie' }
		]
	},
	{ label: 'gateway', value: 'gateway', badge: '1', children: [] }
]

describe('field accessors (rokkit List-shaped defaults)', () => {
	it('reads label/value/badge by default keys', () => {
		expect(labelOf(groups[0])).toBe('story-smith')
		expect(valueOf(groups[0])).toBe('story-smith')
		expect(badgeOf(groups[0])).toBe('13')
		expect(badgeOf({ label: 'x' })).toBeUndefined()
	})

	it('falls back to the raw item as value when no value key exists', () => {
		expect(valueOf('plain')).toBe('plain')
		expect(labelOf('plain')).toBe('plain')
	})

	it('remaps keys via fields', () => {
		const item = { name: 'Mail', id: 'mail-1', count: 8, kids: [{ name: 'Inbox', id: 'inbox' }] }
		const fields = { label: 'name', value: 'id', badge: 'count', children: 'kids' }
		expect(labelOf(item, fields)).toBe('Mail')
		expect(valueOf(item, fields)).toBe('mail-1')
		expect(badgeOf(item, fields)).toBe('8')
		expect(childrenOf(item, fields)).toEqual([{ name: 'Inbox', id: 'inbox' }])
	})

	it('childrenOf is empty for leaves and non-array children', () => {
		expect(childrenOf({ label: 'leaf' })).toEqual([])
		expect(childrenOf({ label: 'x', children: 'nope' })).toEqual([])
		expect(childrenOf(groups[1])).toEqual([])
	})

	it('isGroupOf follows the children array, even an empty one', () => {
		expect(isGroupOf(groups[0])).toBe(true)
		expect(isGroupOf(groups[1])).toBe(true)
		expect(isGroupOf({ label: 'leaf' })).toBe(false)
		expect(isGroupOf('plain')).toBe(false)
	})
})

describe('expandedForValue', () => {
	it('opens the group containing the value', () => {
		expect([...expandedForValue(groups, 'story-smith/magpie')]).toEqual(['story-smith'])
	})

	it('opens the group itself when the value is the group', () => {
		expect([...expandedForValue(groups, 'gateway')]).toEqual(['gateway'])
	})

	it('is empty when nothing matches', () => {
		expect(expandedForValue(groups, 'nope').size).toBe(0)
		expect(expandedForValue(groups, undefined).size).toBe(0)
		expect(expandedForValue(groups, null).size).toBe(0)
		expect(expandedForValue(groups, '').size).toBe(0)
	})

	it('honours remapped fields', () => {
		const items = [{ name: 'Mail', id: 'mail-1', kids: [{ name: 'Inbox', id: 'inbox' }] }]
		const fields = { label: 'name', value: 'id', badge: 'count', children: 'kids' }
		expect([...expandedForValue(items, 'inbox', fields)]).toEqual(['mail-1'])
	})
})

describe('toggleExpanded', () => {
	it('adds and removes a group key without mutating the input', () => {
		const before = new Set<string>(['a'])
		const collapsed = toggleExpanded(before, 'b')
		expect([...collapsed].sort()).toEqual(['a', 'b'])
		expect([...before]).toEqual(['a'])
		expect([...toggleExpanded(collapsed, 'a')]).toEqual(['b'])
	})
})
