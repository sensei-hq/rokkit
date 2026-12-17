/* CardList ships base structure + per-style colours (the relay prototype's scoped
 * <style> split along the theme/layout line). Pin both layers: base carries the
 * [data-cardlist-*] structure, zen-sumi carries the ink-on-paper states — resting
 * items step down to ink-mute in dark mode only, hover washes paper-mute, the active
 * item inverts to ink fill / paper text (the same states as zen-sumi List). */
import { describe, it, expect } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'

const read = (p) => {
	const path = join(process.cwd(), 'packages/themes/src', p)
	return existsSync(path)
		? readFileSync(path, 'utf-8').replace(/\/\*[\s\S]*?\*\//g, '')
		: ''
}

describe('cardlist css — base structure', () => {
	const base = read('base/cardlist.css')

	it('base is imported by the base bundle', () => {
		expect(read('base/index.css')).toContain("cardlist.css")
	})

	it('structures the card stack, groups, header, body and rows by data attributes', () => {
		for (const hook of [
			'[data-cardlist]',
			'[data-cardlist-group]',
			'[data-cardlist-head]',
			'[data-cardlist-body]',
			'[data-cardlist-item]'
		]) {
			expect(base, hook).toContain(hook)
		}
	})
})

describe('cardlist css — zen-sumi states (dark and light)', () => {
	const zen = read('zen-sumi/cardlist.css')

	it('zen-sumi is imported by the zen-sumi bundle', () => {
		expect(read('zen-sumi/index.css')).toContain("cardlist.css")
	})

	it('paints the group card on paper-soft with a paper-edge frame', () => {
		expect(zen).toMatch(/\[data-cardlist-group\][^{]*\{[^}]*paper-soft/)
		expect(zen).toMatch(/\[data-cardlist-group\][^{]*\{[^}]*paper-edge/)
	})

	it('resting items step down to ink-mute in dark mode only', () => {
		expect(zen).toMatch(
			/\[data-mode='dark'\][^{]*\[data-cardlist-item\][^{]*\{[^}]*ink-mute/
		)
	})

	it('hover washes paper-mute; the active item inverts ink/paper', () => {
		expect(zen).toMatch(/\[data-cardlist-item\]:hover[^{]*\{[^}]*paper-mute/)
		expect(zen).toMatch(/\[data-cardlist-item\]\[data-active\][^{]*\{[^}]*ink/)
		expect(zen).toMatch(/\[data-cardlist-item\]\[data-active\][^{]*\{[^}]*paper/)
	})
})
