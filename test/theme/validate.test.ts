import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { validateTheme, resolveTheme, COLOR_ROLES } from '../../src/theme/record.ts'
import { contrast, oklabL, resolveColor, toHex } from '../../src/theme/color.ts'

const root = join(__dirname, '..', '..')
const load = (p: string) => JSON.parse(readFileSync(join(root, p), 'utf8'))
const RECORDS = {
  'maison-dawn': 'themes/maison-dawn.theme.json',
  'maison-night': 'themes/maison-night.theme.json',
  garden: 'fixtures/garden/garden.theme.json',
}
const garden = () => load(RECORDS.garden)

describe('brand-theme/v1 records', () => {
  for (const [id, path] of Object.entries(RECORDS)) {
    it(`${id} validates with no problems`, () => {
      expect(validateTheme(load(path))).toEqual([])
    })
  }

  it('refuses a bare hex outside tokens, naming the field', () => {
    const r = garden()
    r.colors.primary = '#1B8A4C'
    const problems = validateTheme(r)
    expect(problems).toContainEqual(expect.objectContaining({ field: 'colors.primary', words: expect.stringContaining('bare hex') }))
  })

  it('names a missing role', () => {
    const r = garden()
    delete r.colors.ring
    expect(validateTheme(r)).toContainEqual(expect.objectContaining({ field: 'colors.ring', words: expect.stringContaining('missing') }))
  })

  it('refuses an unknown format', () => {
    const r = garden()
    r.format = 'brand-theme/v2'
    expect(validateTheme(r)).toContainEqual(expect.objectContaining({ field: 'format', words: expect.stringContaining('unknown') }))
  })

  it('names a text pair under 4.5 and its contrast', () => {
    const r = garden()
    r.tokens.pale = '#DDEEE4'
    r.colors['muted-foreground'] = 'pale'
    const p = validateTheme(r).find((x) => x.field === 'colors.muted-foreground')
    expect(p).toBeDefined()
    expect(p!.words).toMatch(/muted-foreground on muted/)
    expect(p!.words).toMatch(/\d+\.\d\d/)
    expect(p!.words).toMatch(/4\.5/)
  })

  it('refuses a contrast exception whose pair got worse than recorded', () => {
    const r = garden()
    r.contrastExceptions[0].contrast = 4.6
    expect(validateTheme(r)).toContainEqual(expect.objectContaining({ field: 'colors.primary-foreground', words: expect.stringContaining('recorded at 4.6') }))
    delete r.contrastExceptions
    expect(validateTheme(r)).toContainEqual(expect.objectContaining({ field: 'colors.primary-foreground', words: 'primary-foreground on primary is 4.39, under 4.5' }))
  })

  it('has the 19 shadcn roles and the 10 extra roles', () => {
    expect(COLOR_ROLES).toHaveLength(29)
  })
})

describe('colour arithmetic', () => {
  it('contrast of black on white is 21', () => {
    expect(contrast('#000000', '#FFFFFF')).toBeCloseTo(21, 2)
  })
  it('OKLab L of white is 100', () => {
    expect(oklabL({ r: 255, g: 255, b: 255 })).toBeCloseTo(100, 1)
    expect(oklabL({ r: 0, g: 0, b: 0 })).toBeCloseTo(0, 1)
  })
  it('mix(a, b N%) is the OKLab mix the browsers draw', () => {
    // Chromium and WebKit (Playwright 1.63) both drew these color-mix(in oklab, ...) values, 2026-11-30.
    const tokens = { night: '#17171A', mist: '#D8D1C4', bronze: '#A8834F' }
    const browser: Record<string, [number, number, number]> = {
      'mix(night, mist 4%)': [29, 29, 32], 'mix(night, mist 8%)': [36, 35, 37], 'mix(night, mist 62%)': [135, 131, 126],
      'mix(night, mist 28%)': [70, 68, 68], 'mix(night, mist 46%)': [104, 101, 98], 'mix(mist, bronze 80%)': [178, 146, 103],
    }
    for (const [expr, [r, g, b]] of Object.entries(browser)) {
      const c = resolveColor(expr, tokens)
      expect(Math.abs(c.r - r), expr).toBeLessThanOrEqual(1)
      expect(Math.abs(c.g - g), expr).toBeLessThanOrEqual(1)
      expect(Math.abs(c.b - b), expr).toBeLessThanOrEqual(1)
    }
  })
  it('a / N% is the token at that opacity', () => {
    expect(resolveColor('ink / 34%', { ink: '#2A231B' })).toEqual({ r: 42, g: 35, b: 27, a: 0.34 })
  })
})

describe('the records carry the approved vibe values (themes.css)', () => {
  // Round 3 values, ported from ~/.supersuit/state/reviews/component-vibe/app/src/themes.css.
  const approved: Record<string, Record<string, string>> = {
    'maison-dawn': {
      background: '#F3E5D5', foreground: '#2A231B', card: '#FAF7F2', popover: '#FAF7F2', primary: '#22324A', 'primary-foreground': '#F3EDE3',
      secondary: '#EADCC9', muted: '#EFE4D6', 'muted-foreground': '#665B4D', accent: '#EDE2D3', destructive: '#9F4B3F', border: '#D9CDBB',
      input: '#C5B399', ring: '#2B3B50', field: '#FFFFFF', raised: '#FCFAF6', skeleton: '#E6D6C2', placeholder: '#A39C93', 'accent-ink': '#2B3B50',
      rec: '#DE6152', 'rec-text': '#9F4B3F', 'on-rec': '#111A22', eyebrow: '#8A7A64',
    },
    'maison-night': {
      background: '#17171A', foreground: '#F4F1EC', card: '#242325', popover: '#29282A', primary: '#A8834F', 'primary-foreground': '#17171A',
      secondary: '#383737', muted: '#29282A', 'muted-foreground': '#87837E', accent: '#272628', destructive: '#E38877', border: '#2A2A2B',
      input: '#464444', ring: '#A8834F', field: '#202023', raised: '#363536', skeleton: '#2C2B2D', placeholder: '#686562', 'accent-ink': '#A8834F',
      rec: '#DE6152', 'rec-text': '#E38877', 'on-rec': '#17171A', eyebrow: '#B29267',
    },
    garden: {
      background: '#FFFFFF', foreground: '#12301E', card: '#F5FAF6', popover: '#FFFFFF', primary: '#1B8A4C', 'primary-foreground': '#FFFFFF',
      secondary: '#E4F4EA', 'secondary-foreground': '#14532D', muted: '#EEF6F0', 'muted-foreground': '#557566', accent: '#E8F5EC', destructive: '#D6453A',
      border: '#DCEBE1', input: '#C4DCCB', ring: '#1B8A4C', field: '#FFFFFF', raised: '#FFFFFF', skeleton: '#E3F0E7', placeholder: '#93AA9C',
      'accent-ink': '#1B8A4C', rec: '#E5534B', 'rec-text': '#C2372E', 'on-rec': '#FFFFFF', eyebrow: '#1B8A4C',
    },
  }
  for (const [id, want] of Object.entries(approved)) {
    it(`${id} resolves, with depth on, to the approved colours`, () => {
      const got = resolveTheme(load(RECORDS[id as keyof typeof RECORDS]))
      for (const [role, hex] of Object.entries(want)) {
        const c = got[role]
        const w = resolveColor('x', { x: hex })
        for (const k of ['r', 'g', 'b'] as const) expect(Math.abs(c[k] - w[k]), `${id} ${role} ${toHex(c)} vs ${hex}`).toBeLessThanOrEqual(1)
      }
    })
  }
  it('the scrims are the approved rgba values', () => {
    expect(resolveTheme(load(RECORDS['maison-dawn'])).scrim).toEqual({ r: 42, g: 35, b: 27, a: 0.34 })
    expect(resolveTheme(load(RECORDS['maison-night'])).scrim).toEqual({ r: 6, g: 6, b: 8, a: 0.62 })
    expect(resolveTheme(load(RECORDS.garden)).scrim).toEqual({ r: 18, g: 48, b: 30, a: 0.3 })
  })
  it('maison night flat keeps round 1 surfaces (the raise is a depth setting)', () => {
    const flat = resolveTheme(load(RECORDS['maison-night']), { flat: true })
    expect(toHex(flat.card)).toBe('#1D1D20')
  })
})
