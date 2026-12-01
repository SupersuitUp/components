import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { PNG } from 'pngjs'
import { threshold } from '../../src/check/depth/bar.ts'
import { describe, expect, it } from 'vitest'
import { measureParts, type Img, type Rect } from '../../src/check/depth/measure.ts'
import { checkDepth } from '../../src/check/depth/check.ts'
import { decodePng } from '../../src/check/depth/png.ts'
import { partsPage, PAGE_PARTS } from '../../src/check/depth/parts-page.ts'
import { oklabL } from '../../src/theme/color.ts'

const S = 3 // device scale

/** The grey whose OKLab L is closest to `L`. */
function grey(L: number): number {
  let best = 0
  for (let g = 0; g < 256; g++) if (Math.abs(oklabL({ r: g, g, b: g }) - L) < Math.abs(oklabL({ r: best, g: best, b: best }) - L)) best = g
  return best
}

/** A 200 x 120 CSS px picture at 3x: a ground at L 90, a face, rows painted below it in CSS px. */
function picture(face: Rect, below: Array<[number, number, number]>): Img {
  const w = 200 * S, h = 120 * S
  const data = new Uint8ClampedArray(w * h * 4)
  const paint = (x0: number, y0: number, x1: number, y1: number, L: number) => {
    const g = grey(L)
    for (let y = Math.round(y0 * S); y < Math.round(y1 * S); y++)
      for (let x = Math.round(x0 * S); x < Math.round(x1 * S); x++) data.set([g, g, g, 255], (y * w + x) * 4)
  }
  paint(0, 0, 200, 120, 90)
  paint(face.x, face.y, face.x + face.width, face.y + face.height, 40)
  const bottom = face.y + face.height
  for (const [from, to, L] of below) paint(face.x, bottom + from, face.x + face.width, bottom + to, L)
  return { width: w, height: h, data }
}

const face: Rect = { x: 40, y: 20, width: 120, height: 40 }

describe('measureParts', () => {
  it('reads the ledge and the drop in OKLab L', () => {
    const img = picture(face, [[0, 2, 60], [3, 10, 84]])
    const m = measureParts(img, { primary: face }, S)
    expect(m.primary.ledge).toBeGreaterThan(28)
    expect(m.primary.ledge).toBeLessThan(32)
    expect(m.primary.drop).toBeGreaterThan(4.5)
    expect(m.primary.drop).toBeLessThan(7.5)
  })

  it('reads no ledge when there is no row under the face', () => {
    const m = measureParts(picture(face, [[3, 10, 84]]), { primary: face }, S)
    expect(Math.abs(m.primary.ledge!)).toBeLessThan(1)
  })

  it('reads the press from the pressed twin\'s rect, and its ledge', () => {
    const img = picture(face, [[0, 2, 60]])
    const twin = { ...face, y: face.y + 2 }
    const m = measureParts(img, { primary: face, 'primary@pressed': twin }, S)
    expect(m.primary.pressMove).toBe(2)
    expect(typeof m.primary.pressLedge).toBe('number')
  })

  it('takes the worst of several instances of one part', () => {
    const a = picture(face, [[0, 2, 60], [3, 10, 84]])
    const second: Rect = { x: 40, y: 70, width: 120, height: 30 }
    const m = measureParts(a, { primary: [face, second] }, S)
    expect(Math.abs(m.primary.ledge!)).toBeLessThan(1) // the second has no ledge
  })

  it('reads a field\'s well and a surface\'s top light', () => {
    const w = 200 * S, h = 120 * S
    const data = new Uint8ClampedArray(w * h * 4).fill(255)
    const field: Rect = { x: 20, y: 20, width: 150, height: 40 }
    const g = grey(70)
    for (let y = Math.round(21 * S); y < Math.round(24 * S); y++)
      for (let x = 0; x < w; x++) data.set([g, g, g, 255], (y * w + x) * 4)
    const m = measureParts({ width: w, height: h, data }, { field, card: field }, S)
    expect(m.field.well).toBeGreaterThan(25)
    // A white face has no room for a top light: the measure is skipped, and the skip is named.
    expect(m.card.top).toBeUndefined()
    expect(m.card.skipped?.top).toMatch(/white/)
  })

  it('reads a face in its side padding, not under its label', () => {
    const img = picture(face, [])
    // A dark label across the whole middle third of the face's middle row.
    const g = grey(5)
    for (let y = Math.round(38 * S); y < Math.round(42 * S); y++)
      for (let x = Math.round(75 * S); x < Math.round(125 * S); x++) img.data.set([g, g, g, 255], (y * img.width + x) * 4)
    const m = measureParts(img, { secondary: face }, S)
    expect(Math.abs(m.secondary.top!)).toBeLessThan(1)
  })

  it('counts a ledge lighter than the page (a bronze button on a night ground)', () => {
    const m = measureParts(picture(face, [[0, 2, 99]]), { primary: face }, S)
    expect(m.primary.ledge).toBeGreaterThan(8)
  })

  it('does not read a 1px hairline ring as a ledge', () => {
    const m = measureParts(picture(face, [[0, 1, 60]]), { primary: face }, S)
    expect(m.primary.ledge).toBeLessThan(1)
  })

  it('reads drop and raise against the bare page when the page gives a ground patch', () => {
    // The band 3-10 px below at L 84 and the ground 24 px below still shaded at L 86 (a wide shadow).
    const img = picture(face, [[3, 10, 84], [20, 30, 86]])
    const m = measureParts(img, { card: face, ground: { x: 0, y: 0, width: 200, height: 10 } }, S)
    expect(m.card.drop).toBeGreaterThan(5)
  })
})

describe('checkDepth', () => {
  const bar = { light: { ledge: 8, drop: 2, top: 2, well: 2, pressMove: 1, pressLedgeOfLedge: 0.5 }, dark: { ledge: 8, drop: 2, top: 2, well: 2, pressMove: 1, pressLedgeOfLedge: 0.5, raise: 2 } }
  const theme = { id: 'garden', ground: 'light' as const }

  it('returns one failure with every field', () => {
    const f = checkDepth(theme, { primary: { ledge: 1, drop: 5, top: 5, pressMove: 2, pressLedge: 0 } }, bar, { parts: ['primary'] })
    expect(f).toEqual([{ theme: 'garden', part: 'primary', measure: 'ledge', value: 1, threshold: 8 }])
  })

  it('a part missing from the page is a failure', () => {
    const f = checkDepth(theme, {}, bar, { parts: ['card'] })
    expect(f).toEqual([{ theme: 'garden', part: 'card', measure: 'present', value: 0, threshold: 1 }])
  })

  it('a pressed ledge at or over half the bar\'s ledge fails', () => {
    const f = checkDepth(theme, { primary: { ledge: 9, drop: 5, top: 5, pressMove: 2, pressLedge: 4 } }, bar, { parts: ['primary'] })
    expect(f).toEqual([{ theme: 'garden', part: 'primary', measure: 'pressLedge', value: 4, threshold: 4 }])
  })

  it('a menu must drop further than a card', () => {
    const f = checkDepth(theme, { card: { drop: 5, top: 5 }, menu: { drop: 4, top: 5 } }, bar, { parts: ['card', 'menu'] })
    expect(f).toEqual([{ theme: 'garden', part: 'menu', measure: 'dropOverCard', value: -1, threshold: 0 }])
  })

  it('a flat bar passes anything', () => {
    expect(checkDepth(theme, {}, 'flat', { parts: ['card'] })).toEqual([])
  })
})

describe('the default bar', () => {
  it('is the midpoint rule applied to the values it records', () => {
    const file = JSON.parse(readFileSync(join(__dirname, '..', '..', 'specs/brand-theme/v1/default-bar.json'), 'utf8'))
    for (const [k, s] of Object.entries(file.spans) as Array<[string, { lo: number; hi: number; threshold: number; separates: boolean }]>) {
      expect(s.separates, k).toBe(true)
      expect(s.threshold, k).toBe(threshold(s.lo, s.hi))
      expect(s.threshold, k).toBeGreaterThan(s.lo)
      expect((s.lo + s.hi) / 2 - s.threshold, k).toBeLessThanOrEqual((s.hi - s.lo) / 3)
      if (k !== 'raise') expect(file.light[k], k).toBe(s.threshold)
      expect(file.dark[k], k).toBe(s.threshold)
    }
    expect(file.pressLedgeRound3Max).toBeLessThan(file.light.pressLedgeOfLedge * file.light.ledge)
    expect(file.diffSpan.separates).toBe(true)
    expect(file.diff).toBe(threshold(file.diffSpan.lo, file.diffSpan.hi))
  })
})

describe('partsPage', () => {
  it('draws every part and a pressed twin for each button and the mic, with the theme inlined', () => {
    const html = partsPage('.theme-garden { --primary: #1B8A4C; }', { theme: 'garden', ground: 'light' })
    expect(html).toContain('.theme-garden { --primary: #1B8A4C; }')
    expect(html).toContain('<html class="theme-garden"')
    for (const p of PAGE_PARTS) expect(html).toContain(`data-part="${p}"`)
    for (const p of ['primary', 'secondary', 'outline', 'destructive', 'mic']) expect(html).toMatch(new RegExp(`data-part="${p}"[^>]*data-pressed="true"`))
  })
})

describe('decodePng', () => {
  it('reads a PNG into RGBA', () => {
    const png = new PNG({ width: 2, height: 1 })
    png.data.set([10, 20, 30, 255, 40, 50, 60, 255])
    const img = decodePng(PNG.sync.write(png))
    expect(img.width).toBe(2)
    expect([...img.data.slice(4, 8)]).toEqual([40, 50, 60, 255])
  })
})
