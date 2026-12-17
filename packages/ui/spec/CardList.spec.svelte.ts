import { describe, it, expect, vi } from 'vitest'
import { render, fireEvent } from '@testing-library/svelte'
import { tick } from 'svelte'
import CardList from '../src/components/CardList.svelte'
import CardListTest from './CardListTest.svelte'

const groups = [
	{
		label: 'story-smith',
		value: 'story-smith',
		badge: '13',
		launchable: true,
		children: [
			{ label: 'booksmith', value: 'story-smith/booksmith' },
			{ label: 'magpie', value: 'story-smith/magpie' }
		]
	},
	{
		label: 'gateway',
		value: 'gateway',
		badge: '1',
		children: [{ label: 'edge', value: 'gateway/edge' }]
	},
	{ label: 'loose-leaf', value: 'loose-leaf' }
]

const bodies = (container: HTMLElement) => container.querySelectorAll('[data-cardlist-body]')

describe('CardList — rendering', () => {
	it('renders groups as cards with toggle, label and badge; leaves as items', async () => {
		const { container } = render(CardList, { props: { items: groups } })
		await tick()
		expect(container.querySelector('[data-cardlist]')).toBeTruthy()
		expect(container.querySelectorAll('[data-cardlist-group]').length).toBe(2)
		const badges = [...container.querySelectorAll('[data-cardlist-badge]')].map((b) =>
			b.textContent?.trim()
		)
		expect(badges).toEqual(['13', '1'])
		// loose leaf renders outside any group body
		const loose = container.querySelector('[data-cardlist-loose]')
		expect(loose?.textContent).toContain('loose-leaf')
	})

	it('value-anchored expansion: only the group containing the value starts open', async () => {
		const { container } = render(CardList, {
			props: { items: groups, value: 'story-smith/magpie' }
		})
		await tick()
		expect(bodies(container).length).toBe(1)
		expect(bodies(container)[0].textContent).toContain('magpie')
		const openToggle = container.querySelector('[data-cardlist-toggle][aria-expanded="true"]')
		expect(openToggle).toBeTruthy()
	})

	it('with no value every group starts collapsed; the toggle opens its group', async () => {
		const { container } = render(CardList, { props: { items: groups } })
		await tick()
		expect(bodies(container).length).toBe(0)
		const toggle = container.querySelector<HTMLElement>('[data-cardlist-toggle]')
		await fireEvent.click(toggle!)
		expect(bodies(container).length).toBe(1)
		await fireEvent.click(toggle!)
		expect(bodies(container).length).toBe(0)
	})

	it('collapsible=false pins groups open and renders no toggle', async () => {
		const { container } = render(CardList, {
			props: { items: groups, collapsible: false }
		})
		await tick()
		expect(bodies(container).length).toBe(2)
		expect(container.querySelector('[data-cardlist-toggle]')).toBeNull()
	})

	it('marks the selected leaf data-active + aria-current', async () => {
		const { container } = render(CardList, {
			props: { items: groups, value: 'gateway/edge' }
		})
		await tick()
		const active = container.querySelector('[data-cardlist-item][data-active]')
		expect(active?.textContent).toContain('edge')
		expect(active?.getAttribute('aria-current')).toBe('true')
	})
})

describe('CardList — selection', () => {
	it('bind:value publishes the leaf value and onselect fires with (value, raw item)', async () => {
		const leaf = groups[0].children[0]
		const { container } = render(CardListTest, {
			props: { items: groups, initial: 'story-smith/magpie' }
		})
		await tick()
		const row = [...container.querySelectorAll('[data-cardlist-item]')].find((r) =>
			r.textContent?.includes('booksmith')
		)
		await fireEvent.click(row!)
		expect(container.querySelector('[data-bound-value]')?.textContent).toBe(
			leaf.value
		)
		expect(container.querySelector('[data-select-log]')?.textContent).toContain(leaf.value)
	})

	it('onselect receives the raw item through the direct prop', async () => {
		const onselect = vi.fn()
		const { container } = render(CardList, { props: { items: groups, onselect } })
		await tick()
		const loose = container.querySelector('[data-cardlist-loose]')!
		await fireEvent.click(loose)
		expect(onselect).toHaveBeenCalledWith('loose-leaf', groups[2])
	})
})

describe('CardList — snippets', () => {
	it('groupContent replaces label+badge; itemContent replaces leaf content; groupActions renders in the header', async () => {
		const { container } = render(CardListTest, {
			props: { items: groups, snippets: true, initial: 'story-smith/magpie' }
		})
		await tick()
		expect(container.querySelector('[data-snippet-group]')?.textContent).toContain(
			'Group: story-smith'
		)
		expect(container.querySelector('[data-cardlist-badge]')).toBeNull()
		const snippetItems = [...container.querySelectorAll('[data-snippet-item]')].map((el) =>
			el.textContent?.trim()
		)
		expect(snippetItems).toContain('Item: magpie')
		expect(snippetItems).toContain('Item: booksmith')
		// launchable group gets the action; the other group does not
		expect(container.querySelectorAll('[data-snippet-action]').length).toBe(1)
	})
})

describe('CardList — fields remap', () => {
	it('reads remapped keys for label/value/badge/children', async () => {
		const items = [
			{
				name: 'Mail',
				id: 'mail-1',
				count: 8,
				kids: [{ name: 'Inbox', id: 'inbox' }]
			}
		]
		const fields = { label: 'name', value: 'id', badge: 'count', children: 'kids' }
		const { container } = render(CardList, { props: { items, fields, value: 'inbox' } })
		await tick()
		expect(container.querySelector('[data-cardlist-badge]')?.textContent?.trim()).toBe('8')
		expect(bodies(container)[0].textContent).toContain('Inbox')
	})
})

describe('CardList — keyboard navigation', () => {
	it('ArrowDown/ArrowUp move focus between controls; ArrowRight expands the group', async () => {
		const { container } = render(CardList, { props: { items: groups } })
		await tick()
		const rows = [...container.querySelectorAll<HTMLElement>('[data-cardlist-focus]')]
		expect(rows.length).toBeGreaterThan(2)
		rows[0].focus()
		await fireEvent.keyDown(rows[0], { key: 'ArrowDown' })
		expect(document.activeElement).toBe(rows[1])
		await fireEvent.keyDown(rows[1], { key: 'ArrowUp' })
		expect(document.activeElement).toBe(rows[0])
		// first control is the first group's toggle: ArrowRight expands it (no value anchor yet)
		await fireEvent.keyDown(rows[0], { key: 'ArrowRight' })
		expect(bodies(container).length).toBe(1)
		await fireEvent.keyDown(rows[0], { key: 'ArrowLeft' })
		expect(bodies(container).length).toBe(0)
	})
})
