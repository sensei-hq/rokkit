import { describe, it, expect, beforeAll, afterEach } from 'vitest'
import base from '../dist/base.css?raw'
import zenSumi from '../dist/zen-sumi.css?raw'

/**
 * CardList under zen-sumi in BOTH modes (#249): group cards sit on paper-soft with a
 * paper-edge frame, resting rows read ink in light and step down to ink-mute in dark
 * (the zen-sumi List treatment), and the active row inverts to ink fill / paper text
 * in either mode. Runs over the BUILT css (dist/) with sentinel token values, so a
 * computed colour proves which token the rule read.
 */
const PREFLIGHT = '*,::before,::after{box-sizing:border-box;border:0 solid}'
const TOKENS = `:root{
	--ink: rgb(10, 20, 30);
	--ink-mute: rgb(40, 50, 60);
	--paper: rgb(250, 240, 230);
	--paper-soft: rgb(245, 235, 225);
	--paper-mute: rgb(235, 225, 215);
	--paper-edge: rgb(200, 190, 180);
	--focus-ring: rgb(1, 2, 3);
	--font-ui: TestUi;
}`

const sheet = document.createElement('style')

beforeAll(() => {
	sheet.textContent = `${PREFLIGHT}\n${TOKENS}\n${base}\n${zenSumi}`
	document.head.appendChild(sheet)
	const still = document.createElement('style')
	still.textContent = '*{transition:none!important}'
	document.head.appendChild(still)
})

afterEach(() => {
	delete document.body.dataset.mode
	document.body.replaceChildren()
})

/** CardList's markup: one group card (plain + active rows) and one loose leaf card. */
function mount(mode?: 'dark' | 'light') {
	document.body.dataset.style = 'zen-sumi'
	if (mode) document.body.dataset.mode = mode
	const root = document.createElement('div')
	root.setAttribute('data-cardlist', '')
	const group = document.createElement('section')
	group.setAttribute('data-cardlist-group', '')
	const head = document.createElement('div')
	head.setAttribute('data-cardlist-head', '')
	const label = document.createElement('span')
	label.setAttribute('data-cardlist-label', '')
	label.textContent = 'Group'
	head.appendChild(label)
	const body = document.createElement('div')
	body.setAttribute('data-cardlist-body', '')
	const row = (text: string, active = false) => {
		const b = document.createElement('button')
		b.type = 'button'
		b.setAttribute('data-cardlist-item', '')
		if (active) b.setAttribute('data-active', '')
		b.textContent = text
		return b
	}
	const plain = row('Plain')
	const active = row('Active', true)
	body.append(plain, active)
	group.append(head, body)
	const loose = row('Loose')
	loose.setAttribute('data-cardlist-loose', '')
	root.append(group, loose)
	document.body.replaceChildren(root)
	return { group, plain, active, loose }
}

describe('zen-sumi CardList — light', () => {
	it('paints group and loose cards paper-soft with a paper-edge frame', () => {
		const { group, loose } = mount('light')
		for (const card of [group, loose]) {
			const style = getComputedStyle(card)
			expect(style.backgroundColor).toBe('rgb(245, 235, 225)')
			expect(style.borderTopColor).toBe('rgb(200, 190, 180)')
		}
	})

	it('resting rows read ink; the active row inverts to ink fill / paper text', () => {
		const { plain, active } = mount('light')
		expect(getComputedStyle(plain).color).toBe('rgb(10, 20, 30)')
		const activeStyle = getComputedStyle(active)
		expect(activeStyle.backgroundColor).toBe('rgb(10, 20, 30)')
		expect(activeStyle.color).toBe('rgb(250, 240, 230)')
	})
})

describe('zen-sumi CardList — dark', () => {
	it('resting rows step down to ink-mute', () => {
		const { plain } = mount('dark')
		expect(getComputedStyle(plain).color).toBe('rgb(40, 50, 60)')
	})

	it('the active row stays inverted; cards keep their light frame tones', () => {
		const { group, active } = mount('dark')
		const activeStyle = getComputedStyle(active)
		expect(activeStyle.backgroundColor).toBe('rgb(10, 20, 30)')
		expect(activeStyle.color).toBe('rgb(250, 240, 230)')
		expect(getComputedStyle(group).backgroundColor).toBe('rgb(245, 235, 225)')
	})
})
