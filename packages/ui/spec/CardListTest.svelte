<script lang="ts">
	/**
	 * Harness for CardList's two-way `value` and snippet slots. The bound value and
	 * the onselect log render into the DOM so a spec can observe both; `snippets`
	 * swaps the default rendering for the three snippet slots.
	 */
	import CardList from '../src/components/CardList.svelte'
	import type { CardListFields } from '../src/types/cardlist.js'

	let {
		items = [],
		fields = undefined,
		collapsible = true,
		initial = undefined,
		snippets = false
	}: {
		items?: unknown[]
		fields?: Partial<CardListFields>
		collapsible?: boolean
		initial?: unknown
		snippets?: boolean
	} = $props()

	let value = $state<unknown>(initial)
	let calls = $state<unknown[]>([])

	const record = (next: unknown) => {
		calls = [...calls, next]
	}
</script>

{#snippet groupContent(item)}
	<span data-snippet-group>Group: {String(item.label ?? '')}</span>
{/snippet}
{#snippet itemContent(item)}
	<span data-snippet-item>Item: {String(item.label ?? '')}</span>
{/snippet}
{#snippet groupActions(item)}
	{#if item.launchable}
		<button type="button" data-snippet-action>Launch</button>
	{/if}
{/snippet}

<output data-bound-value>{String(value ?? '—')}</output>
<output data-select-log>{calls.map((c) => String(c)).join(',')}</output>

{#if snippets}
	<CardList
		{items}
		{fields}
		{collapsible}
		bind:value
		onselect={record}
		{groupContent}
		{itemContent}
		{groupActions}
	/>
{:else}
	<CardList {items} {fields} {collapsible} bind:value onselect={record} />
{/if}
