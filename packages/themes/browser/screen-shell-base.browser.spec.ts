import { describe, it, expect, beforeAll, afterEach } from 'vitest'
import base from '../dist/base.css?raw'

/**
 * ScreenShell under BASE CSS ALONE (#251) — the presetRokkit consumer shape (tokens
 * from the preset, no per-style file). Before the fix every band border computed to
 * the preflight `rgb(229,231,235)` and the search box rendered light in dark mode.
 * Sentinel tokens prove which var each computed value read, in both modes.
 */
const PREFLIGHT = '*,::before,::after{box-sizing:border-box;border:0 solid}'
const TOKENS = `:root{
	--ink: rgb(10, 20, 30);
	--ink-mute: rgb(40, 50, 60);
	--paper: rgb(250, 240, 230);
	--paper-soft: rgb(245, 235, 225);
	--paper-mute: rgb(235, 225, 215);
	--paper-edge: rgb(200, 190, 180);
	--accent: rgb(200, 80, 40);
	--font-display: TestDisplay;
	--font-ui: TestUi;
}`

const sheet = document.createElement('style')

beforeAll(() => {
	sheet.textContent = `${PREFLIGHT}\n${TOKENS}\n${base}`
	document.head.appendChild(sheet)
	const still = document.createElement('style')
	still.textContent = '*{transition:none!important}'
	document.head.appendChild(still)
})

afterEach(() => {
	delete document.body.dataset.mode
	document.body.replaceChildren()
})

function mount(mode: 'dark' | 'light', dividers?: string) {
	document.body.dataset.mode = mode
	const shell = document.createElement('div')
	shell.setAttribute('data-screen-shell', '')
	if (dividers !== undefined) shell.setAttribute('data-dividers', dividers)
	const mark = document.createElement('span')
	mark.setAttribute('data-screen-mark', '')
	mark.textContent = '結'
	const search = document.createElement('label')
	search.setAttribute('data-screen-search', '')
	const main = document.createElement('div')
	main.setAttribute('data-screen-main', '')
	const sidebar = document.createElement('aside')
	sidebar.setAttribute('data-screen-sidebar', '')
	sidebar.setAttribute('data-side', 'right')
	const footer = document.createElement('div')
	footer.setAttribute('data-screen-footer', '')
	shell.append(mark, search, main, sidebar, footer)
	document.body.replaceChildren(shell)
	return { mark, search, main, sidebar, footer }
}

describe('ScreenShell base-only rendering (#251)', () => {
	it('dark: band borders compute to the paper-edge token, not preflight gray', () => {
		const { main, sidebar, footer } = mount('dark')
		expect(getComputedStyle(main).borderTopColor).toBe('rgb(200, 190, 180)')
		expect(getComputedStyle(sidebar).borderInlineStartColor).toBe('rgb(200, 190, 180)')
		expect(getComputedStyle(footer).borderTopColor).toBe('rgb(200, 190, 180)')
	})

	it('light: band borders compute to the paper-edge token', () => {
		const { main } = mount('light')
		expect(getComputedStyle(main).borderTopColor).toBe('rgb(200, 190, 180)')
	})

	it('dark: the search box sits on paper-soft, not light', () => {
		const { search } = mount('dark')
		const style = getComputedStyle(search)
		expect(style.backgroundColor).toBe('rgb(245, 235, 225)')
		expect(style.color).toBe('rgb(40, 50, 60)')
		expect(style.borderTopColor).toBe('rgb(200, 190, 180)')
	})

	it('the mark takes the display face and accent colour from base', () => {
		const { mark } = mount('dark')
		const style = getComputedStyle(mark)
		expect(style.fontFamily).toBe('TestDisplay')
		expect(style.color).toBe('rgb(200, 80, 40)')
	})

	it('data-dividers="" drops band borders; a list keeps only its bands', () => {
		const off = mount('dark', '')
		expect(getComputedStyle(off.main).borderTopWidth).toBe('0px')
		expect(getComputedStyle(off.footer).borderTopWidth).toBe('0px')
		const listed = mount('dark', 'main')
		expect(getComputedStyle(listed.main).borderTopWidth).toBe('1px')
		expect(getComputedStyle(listed.footer).borderTopWidth).toBe('0px')
		expect(getComputedStyle(listed.sidebar).borderInlineStartWidth).toBe('0px')
	})
})
