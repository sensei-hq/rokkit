<script lang="ts">
	/**
	 * CardList — a collapsible, grouped card list with List-shaped semantics.
	 *
	 * Ported from the relay prototype (`CollapsibleCardList`): same data contract
	 * (`label`/`value`/`badge`/`children` fields, raw-item snippets, value-anchored
	 * expansion) with the palette hardcoded there moved to @rokkit/themes
	 * (`[data-cardlist-*]` selectors in base + per-style files).
	 *
	 * Unlike List it renders no ProxyTree flat view: each group is a card whose
	 * header holds the toggle, label, badge and `groupActions` as SIBLINGS — action
	 * buttons are never nested inside the toggle button. Keyboard movement is the
	 * prototype's own handler over `[data-cardlist-focus]` controls (the Navigator
	 * stack expects List's flat DOM). Snippets receive the raw item.
	 *
	 * Data attributes on rendered elements:
	 *   data-cardlist            — root (role="group")
	 *   data-collapsible         — "true" on the root when collapsible
	 *   data-cardlist-group      — a group's card; data-key = its value key
	 *   data-expanded            — presence when the group is open
	 *   data-cardlist-head       — header row (toggle / label / badge / actions)
	 *   data-cardlist-toggle     — the expand/collapse button
	 *   data-cardlist-expand-icon — chevron span inside the toggle
	 *   data-cardlist-label      — group label (or groupContent)
	 *   data-cardlist-badge      — badge text on the header
	 *   data-cardlist-actions    — groupActions wrapper, pushed to the right edge
	 *   data-cardlist-body       — the group's open leaf rows
	 *   data-cardlist-item       — a leaf row button
	 *   data-cardlist-loose      — a top-level leaf (its own card frame)
	 *   data-cardlist-focus      — keyboard-navigation stop (toggle + item buttons)
	 *   data-active              — the row matching the bound value
	 */
	import { DEFAULT_STATE_ICONS } from '@rokkit/core'
	import { messages } from '@rokkit/states'
	import type { ListStateIcons } from '../types/list.js'
	import type { CardListItem, CardListProps } from '../types/cardlist.js'
	import {
		badgeOf,
		childrenOf,
		expandedForValue,
		isGroupOf,
		labelOf,
		toggleExpanded,
		valueOf
	} from '../utils/cardlist.js'

	let {
		items = [],
		fields = undefined,
		value = $bindable(),
		collapsible = true,
		label = messages.list.label,
		icons: userIcons = {} as ListStateIcons,
		onselect,
		groupContent,
		itemContent,
		groupActions,
		class: className = ''
	}: CardListProps = $props()

	const icons = $derived({ ...DEFAULT_STATE_ICONS.accordion, ...userIcons })

	// Same uid approach as Tooltip (no SSR id primitive in house use yet).
	const uid = Math.random().toString(36).slice(2, 8)
	let expanded = $state<Set<string>>(new Set())

	// Value-anchored expansion (List collapsible semantics): selecting a value opens
	// its group; manual toggles last until the next value/items change re-anchors.
	$effect(() => {
		if (!collapsible) {
			expanded = new Set(
				items.filter((it) => isGroupOf(it, fields)).map((it) => String(valueOf(it, fields)))
			)
		} else {
			expanded = expandedForValue(items, value, fields)
		}
	})

	const keyOf = (item: unknown) => String(valueOf(item, fields))

	function toggle(item: unknown) {
		expanded = toggleExpanded(expanded, keyOf(item))
	}

	function select(item: unknown) {
		const next = valueOf(item, fields)
		// List's guard: re-activating the current row fires onselect but must not
		// republish `value` — a write would re-anchor and collapse hand-opened groups.
		if (next !== value) value = next
		onselect?.(next, item)
	}

	function moveBy(rows: HTMLElement[], idx: number, delta: number | undefined): boolean {
		if (delta === undefined || !rows[idx + delta]) return false
		rows[idx + delta].focus()
		return true
	}

	function jumpTo(rows: HTMLElement[], key: string): boolean {
		const target = key === 'Home' ? rows[0] : key === 'End' ? rows[rows.length - 1] : undefined
		if (!target) return false
		target.focus()
		return true
	}

	/** ArrowRight expands / ArrowLeft collapses the focused row's group; true when it acted. */
	function toggleGroupForKey(row: HTMLElement, key: string): boolean {
		const expand = key === 'ArrowRight' ? true : key === 'ArrowLeft' ? false : undefined
		const groupEl = row.closest<HTMLElement>('[data-cardlist-group]')
		if (expand === undefined || !groupEl) return false
		const groupKey = groupEl.getAttribute('data-key') ?? ''
		if (expand === expanded.has(groupKey)) return false
		expanded = toggleExpanded(expanded, groupKey)
		return true
	}

	function onKeydown(e: KeyboardEvent) {
		const root = e.currentTarget as HTMLElement
		const rows = [...root.querySelectorAll<HTMLElement>('[data-cardlist-focus]')]
		const idx = rows.indexOf(document.activeElement as HTMLElement)
		if (idx < 0) return
		const handled =
			moveBy(rows, idx, { ArrowDown: 1, ArrowUp: -1 }[e.key]) ||
			jumpTo(rows, e.key) ||
			toggleGroupForKey(rows[idx], e.key)
		if (handled) e.preventDefault()
	}
</script>

<!-- All controls inside are native buttons; the container handler only adds arrow-key movement between them. -->
<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div
	data-cardlist
	data-collapsible={collapsible || undefined}
	class={className || undefined}
	role="group"
	aria-label={label}
	onkeydown={onKeydown}
>
	{#each items as item, i (i)}
		{@const key = keyOf(item)}
		{@const kids = childrenOf(item, fields)}
		{#if isGroupOf(item, fields)}
			<section
				data-cardlist-group
				data-key={key}
				data-expanded={expanded.has(key) || undefined}
			>
				<div data-cardlist-head>
					{#if collapsible && kids.length > 0}
						<button
							type="button"
							data-cardlist-toggle
							data-cardlist-focus
							aria-expanded={expanded.has(key)}
							aria-controls="cardlist-body-{uid}-{i}"
							aria-label={`${expanded.has(key) ? 'Collapse' : 'Expand'} ${labelOf(item, fields)}`}
							onclick={() => toggle(item)}
						>
							<span
								data-cardlist-expand-icon
								class={expanded.has(key) ? icons.opened : icons.closed}
								aria-hidden="true"
							></span>
						</button>
					{/if}
					<span data-cardlist-label>
						{#if groupContent}{@render groupContent(item as CardListItem)}
						{:else}{labelOf(item, fields)}{/if}
					</span>
					{#if !groupContent && badgeOf(item, fields) !== undefined}
						<span data-cardlist-badge>{badgeOf(item, fields)}</span>
					{/if}
					{#if groupActions}
						<span data-cardlist-actions>{@render groupActions(item as CardListItem)}</span>
					{/if}
				</div>
				{#if kids.length > 0 && (expanded.has(key) || !collapsible)}
					<div
						data-cardlist-body
						id="cardlist-body-{uid}-{i}"
						role="group"
						aria-label={labelOf(item, fields)}
					>
						{#each kids as child, j (j)}
							<button
								type="button"
								data-cardlist-item
								data-cardlist-focus
								data-active={valueOf(child, fields) === value || undefined}
								aria-current={valueOf(child, fields) === value || undefined}
								onclick={() => select(child)}
							>
								{#if itemContent}{@render itemContent(child as CardListItem)}
								{:else}{labelOf(child, fields)}{/if}
							</button>
						{/each}
					</div>
				{/if}
			</section>
		{:else}
			<button
				type="button"
				data-cardlist-item
				data-cardlist-loose
				data-cardlist-focus
				data-active={valueOf(item, fields) === value || undefined}
				aria-current={valueOf(item, fields) === value || undefined}
				onclick={() => select(item)}
			>
				{#if itemContent}{@render itemContent(item as CardListItem)}
				{:else}{labelOf(item, fields)}{/if}
			</button>
		{/if}
	{/each}
</div>
