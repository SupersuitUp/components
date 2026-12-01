// Maison's theme records are made in the Continental Works universe, by generators/maison-roles, which
// writes out/maison-dawn.theme.json and out/maison-night.theme.json. themes/maison-*.theme.json here are
// copies of those files. This test fails when a copy differs from the universe's, so a hand edit here, or
// a regenerated universe not copied over, cannot pass unnoticed. Fix it by copying the universe's out/
// files into themes/, never by editing the copy.
//
// Where the universe is: UNIVERSE_DIR, else the first continental-works-universe checkout found beside
// this repo or beside any folder above it, directly or one folder down (checkouts often sit side by side
// in grouping folders).
// With no universe checkout on this machine the test passes and prints why.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = resolve(__dirname, '..', '..')
const OUT = join('generators', 'maison-roles', 'out')
const THEMES = ['maison-dawn.theme.json', 'maison-night.theme.json']

function findUniverse(): string | undefined {
  if (process.env.UNIVERSE_DIR) return resolve(process.env.UNIVERSE_DIR)
  for (let dir = dirname(ROOT); ; dir = dirname(dir)) {
    const direct = join(dir, 'continental-works-universe')
    if (existsSync(join(direct, OUT))) return direct
    let entries: string[] = []
    try { entries = readdirSync(dir) } catch { entries = [] }
    for (const entry of entries) {
      const candidate = join(dir, entry, 'continental-works-universe')
      if (existsSync(join(candidate, OUT))) return candidate
    }
    if (dirname(dir) === dir) return undefined
  }
}

const universe = findUniverse()

describe('Maison theme records are copies of the universe', () => {
  if (!universe) {
    it('skips the comparison: no universe checkout on this machine', () => {
      console.log('universe-copy: no continental-works-universe checkout found (set UNIVERSE_DIR); nothing to compare')
    })
    return
  }

  it.each(THEMES)('themes/%s is byte for byte the universe\'s out/ file', (name) => {
    const theirs = join(universe, OUT, name)
    expect(existsSync(theirs), `${theirs} is missing: the universe's generator did not write it`).toBe(true)
    const ours = readFileSync(join(ROOT, 'themes', name), 'utf8')
    expect(ours, `themes/${name} differs from ${theirs}: copy the universe's file over it`).toBe(readFileSync(theirs, 'utf8'))
  })
})
