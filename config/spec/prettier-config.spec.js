/* The icons build died at its format step: "Invalid configuration for file lib/app.json:
 * Unexpected token ':'". Root cause: package.json points prettier at the extensionless
 * config/.prettierrc (JSON loaded as JavaScript) and the icons package formatted `.`
 * with no explicit config — generated lib/ bundles were one working config away from a
 * wholesale tabs→spaces rewrite. Pin both halves: JSON config by extension, and a
 * format script scoped to hand-authored scripts/ with explicit --config/--ignore-path. */
import { describe, it, expect } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = join(import.meta.dirname, '..', '..')
const read = (path) => readFileSync(join(ROOT, path), 'utf-8')

describe('prettier config resolution (#247)', () => {
	const rootPkg = JSON.parse(read('package.json'))
	const iconsPkg = JSON.parse(read('packages/icons/package.json'))

	it('the root prettier path resolves to an existing .json file (unambiguous JSON loading)', () => {
		expect(rootPkg.prettier).toMatch(/\.json$/)
		expect(existsSync(join(ROOT, rootPkg.prettier))).toBe(true)
		expect(() => JSON.parse(read(rootPkg.prettier))).not.toThrow()
	})

	it('the root format script passes that config explicitly', () => {
		expect(rootPkg.scripts.format).toContain(`--config ${rootPkg.prettier.replace('./', '')}`)
	})

	it('the icons format script is scoped to scripts/ with explicit config + ignore-path', () => {
		const format = iconsPkg.scripts.format
		expect(format).toContain('--config ../../config/.prettierrc.json')
		expect(format).toContain('--ignore-path ../../config/.prettierignore')
		expect(format).toMatch(/--write scripts\s*$/)
		expect(format).not.toMatch(/--write \.\s*$/)
	})
})
