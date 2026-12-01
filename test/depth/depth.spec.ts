// The depth check, seen to fail before it guards anything: round 3 (approved 2026-12-01) passes and
// round 1 (the same record compiled flat) fails, for every theme, in Chromium and WebKit.
// DEPTH_BAR=<file> holds the themes to another bar (the red run used one with every threshold at 100).
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from '@playwright/test'
import { compileTheme } from '../../src/theme/compile.ts'
import type { BrandTheme } from '../../src/theme/record.ts'
import { checkDepth, DEFAULT_PARTS, type BarFile } from '../../src/check/depth/check.ts'
import { measureParts } from '../../src/check/depth/measure.ts'
import { decodePng } from '../../src/check/depth/png.ts'
import { shootParts } from '../../src/check/depth/shoot.ts'
import { depthCompare } from '../../src/check/depth/crop.ts'

// The crop pictures go here (DEPTH_OUT overrides): depth-compare-<theme>.png, flat left, compiled right.
const OUT = process.env.DEPTH_OUT ?? join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'depth-compare')

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const THEMES = ['themes/maison-dawn.theme.json', 'themes/maison-night.theme.json', 'fixtures/garden/garden.theme.json']
const defaultBar: BarFile = JSON.parse(readFileSync(process.env.DEPTH_BAR ?? join(root, 'specs/brand-theme/v1/default-bar.json'), 'utf8'))

const barOf = (r: BrandTheme) => (r.depthBar === 'default' ? defaultBar : r.depthBar === 'flat' ? 'flat' : (r.depthBar as unknown as BarFile))

for (const path of THEMES) {
  const r: BrandTheme = JSON.parse(readFileSync(join(root, path), 'utf8'))
  const theme = { id: r.id, ground: r.ground }
  const view = { theme: r.id, ground: r.ground }

  test.describe(r.id, () => {
    test('round 3 passes', async ({ page }) => {
      const shot = await shootParts(page, compileTheme(r).css, view)
      const m = measureParts(decodePng(shot.png), shot.rects, shot.scale)
      expect(checkDepth(theme, m, barOf(r), { parts: DEFAULT_PARTS })).toEqual([])
    })

    test('round 1 fails', async ({ page }) => {
      const shot = await shootParts(page, compileTheme(r, { flat: true }).css, view)
      const m = measureParts(decodePng(shot.png), shot.rects, shot.scale)
      const failures = checkDepth(theme, m, barOf(r), { parts: DEFAULT_PARTS })
      const named = failures.map((f) => `${f.part} ${f.measure}`)
      expect(named).toContain('primary ledge')
      expect(named).toContain('card drop')
    })

    test('the crop check: compiled differs from flat by at least the bar', async ({ page }, info) => {
      const { file, diff } = await depthCompare(page, r, join(OUT, info.project.name))
      expect(typeof defaultBar.diff, 'default-bar.json has no diff yet').toBe('number')
      expect(diff, file).toBeGreaterThanOrEqual(defaultBar.diff as number)
    })

    test('the crop check: flat beside flat falls under the bar', async ({ page }, info) => {
      const { diff } = await depthCompare(page, r, join(OUT, info.project.name), { right: 'flat' })
      expect(typeof defaultBar.diff, 'default-bar.json has no diff yet').toBe('number')
      expect(diff).toBeLessThan(defaultBar.diff as number)
    })
  })
}

test('a part missing from the page is a failure, never a skip', async ({ page }) => {
  const r: BrandTheme = JSON.parse(readFileSync(join(root, THEMES[0]), 'utf8'))
  const shot = await shootParts(page, compileTheme(r).css, { theme: r.id, ground: r.ground, parts: ['primary', 'card'] })
  const m = measureParts(decodePng(shot.png), shot.rects, shot.scale)
  const failures = checkDepth({ id: r.id, ground: r.ground }, m, defaultBar, { parts: DEFAULT_PARTS })
  expect(failures.filter((f) => f.measure === 'present').map((f) => f.part).sort()).toEqual(['destructive', 'field', 'menu', 'mic', 'outline', 'secondary'])
})
