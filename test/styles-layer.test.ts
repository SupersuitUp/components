// Changed 2026-12-03 (gap found moving the Us, Family, First Years and Continent templates): the library's stylesheets
// are built into the cascade layer `components`, so a utility class an app passes in `className` (Tailwind v4 puts
// utilities in the later `utilities` layer) beats the library, and an app's own unlayered CSS beats it too. Any author
// style still beats the browser's defaults. Each built file first declares Tailwind v4's layer order, so the order holds
// whichever stylesheet the page loads first. This test builds the CSS into a scratch folder and reads what was built.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, relative, resolve } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'

const ROOT = resolve(__dirname, '..')
const SRC = join(ROOT, 'src')
const walk = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p] })
const out = mkdtempSync(join(tmpdir(), 'ss-css-'))
afterAll(() => rmSync(out, { recursive: true, force: true }))

/** The text of the one top-level block that opens at `start` (its `{`), braces balanced. */
function block(css: string, start: number): { body: string; end: number } {
  let depth = 0
  for (let i = start; i < css.length; i++) {
    if (css[i] === '{') depth++
    else if (css[i] === '}' && --depth === 0) return { body: css.slice(start + 1, i), end: i }
  }
  throw new Error('unbalanced braces')
}
const noComments = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '')

describe('the built stylesheets sit in the components layer', () => {
  execFileSync(process.execPath, [join(ROOT, 'scripts/copy-css.mjs'), out])
  const sources = walk(SRC).filter((p) => p.endsWith('.css'))

  it('every component stylesheet is built', () => {
    expect(sources.length).toBeGreaterThan(5)
    for (const src of sources) expect(statSync(join(out, relative(SRC, src))).isFile(), relative(SRC, src)).toBe(true)
  })

  it.each(sources.map((s) => relative(SRC, s)))('%s: the layer order first, then every rule inside @layer components', (name) => {
    const built = noComments(readFileSync(join(out, name), 'utf8')).trim()
    expect(built.startsWith('@layer theme, base, components, utilities;')).toBe(true)
    const open = built.indexOf('@layer components {')
    expect(open).toBeGreaterThan(-1)
    expect(built.slice('@layer theme, base, components, utilities;'.length, open).trim()).toBe('')
    const { body, end } = block(built, built.indexOf('{', open))
    expect(built.slice(end + 1).trim(), 'nothing after the layer').toBe('')
    // The layer holds the whole source, unchanged.
    expect(body.trim()).toBe(noComments(readFileSync(join(SRC, name), 'utf8')).trim())
  })

  it('no source stylesheet names a layer or imports another, so the build alone decides the layer', () => {
    for (const src of sources) expect(readFileSync(src, 'utf8'), relative(SRC, src)).not.toMatch(/@layer|@import|@charset/)
  })
})
