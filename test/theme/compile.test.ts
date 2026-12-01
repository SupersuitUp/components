import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { compileTheme } from '../../src/theme/compile.ts'
import type { BrandTheme } from '../../src/theme/record.ts'

const root = join(__dirname, '..', '..')
const load = (p: string): BrandTheme => JSON.parse(readFileSync(join(root, p), 'utf8'))
const dawn = () => load('themes/maison-dawn.theme.json')
const night = () => load('themes/maison-night.theme.json')
const garden = () => load('fixtures/garden/garden.theme.json')
const varOf = (css: string, name: string) => new RegExp(`${name}:\\s*([^;]+);`).exec(css)?.[1]

describe('compileTheme', () => {
  it('compiles Maison Dawn to the approved values', () => {
    const { css } = compileTheme(dawn())
    expect(css).toContain('.theme-maison-dawn, [data-theme="maison-dawn"] {')
    expect(varOf(css, '--primary')?.toLowerCase()).toBe('#22324a')
    expect(varOf(css, '--radius')).toBe('10px')
    expect(varOf(css, '--shade-rgb')).toBe('42 35 27')
    expect(varOf(css, '--btn-primary')).toContain('0 2px 0 var(--primary-edge)')
    expect(varOf(css, '--press-move')).toBe('2px')
    expect(varOf(css, '--lift')).toBe('rgb(255 255 255 / 0.85)')
    expect(varOf(css, '--btn-lift')).toBe('rgb(255 255 255 / 0.42)')
    expect(varOf(css, '--primary-edge')).toBe('color-mix(in oklab, var(--primary), black 45%)')
    expect(varOf(css, '--quiet-edge')).toBe('#C9B79C')
    expect(varOf(css, '--scrim')).toBe('rgb(42 35 27 / 0.34)')
    expect(varOf(css, '--font-display')).toBe('"Instrument Serif", Georgia, serif')
  })

  it('writes the eleven utilities, and pressed moves by --press-move', () => {
    const { css } = compileTheme(dawn())
    for (const u of ['elev-1', 'elev-3', 'elev-primary', 'elev-btn', 'well', 'pressed', 'sheen-surface', 'sheen-popover', 'sheen-primary', 'sheen-quiet', 'sheen-tint']) {
      expect(css).toContain(`@utility ${u} {`)
    }
    expect(css).toMatch(/@utility pressed \{[^}]*transform: translateY\(var\(--press-move\)\)/)
  })

  it('applies night\'s raise with depth on and leaves it out flat', () => {
    expect(varOf(compileTheme(night()).css, '--card')).toBe('#242325')
    expect(varOf(compileTheme(night(), { flat: true }).css, '--card')).toBe('#1D1D20')
    expect(varOf(compileTheme(night()).css, '--lift')).toBe('rgb(244 241 236 / 0.18)')
    expect(varOf(compileTheme(night()).css, '--sheen-tint')).toContain('0.07')
  })

  it('flat: every shadow a hairline ring, no lights, no sheens, no ledge, no press move', () => {
    const { css } = compileTheme(dawn(), { flat: true })
    expect(varOf(css, '--press-move')).toBe('0px')
    expect(css).not.toContain('0 2px 0')
    expect(varOf(css, '--lift')).toBe('transparent')
    for (const s of ['--sheen-surface', '--sheen-popover', '--sheen-primary', '--sheen-quiet', '--sheen-tint']) expect(varOf(css, s)).toBe('none')
    for (const s of ['--elev-3', '--btn-primary', '--btn-quiet', '--press', '--well']) {
      expect(varOf(css, s)).toBe('0 0 0 1px rgb(var(--shade-rgb) / calc(0.10 * var(--shade)))')
    }
  })

  it('refuses a bare hex, naming the field', () => {
    const r = garden()
    ;(r.colors as any).primary = '#1B8A4C'
    expect(() => compileTheme(r)).toThrow(/colors\.primary.*bare hex/)
  })

  it('--only depth leaves out the colour roles except --raised, keeps every rule under the scope, and maps', () => {
    const { css } = compileTheme(dawn(), { only: 'depth', scope: 'html[data-depth="on"]', map: { primary: 'var(--color-primary)', card: 'var(--color-card)' } })
    expect(css).not.toMatch(/--background:/)
    expect(css).not.toMatch(/--foreground:/)
    expect(varOf(css, '--raised')).toBe('#FCFAF6')
    expect(varOf(css, '--primary')).toBe('var(--color-primary)')
    expect(varOf(css, '--card')).toBe('var(--color-card)')
    expect(varOf(css, '--press-move')).toBe('2px')
    expect(css).not.toContain('@utility')
    // One rule, the scope: nothing sets a value outside it.
    const body = css.replace(/\/\*[\s\S]*?\*\//g, '').trim()
    expect(body.startsWith('html[data-depth="on"] {')).toBe(true)
    expect(body.indexOf('}')).toBe(body.length - 1)
  })

  it('the registry item is a registry:theme named theme-<id>', () => {
    const { registryItem } = compileTheme(dawn()) as { registryItem: any }
    expect(registryItem.type).toBe('registry:theme')
    expect(registryItem.name).toBe('theme-maison-dawn')
    expect(registryItem.cssVars.light.primary).toBe('#22324A')
    expect(registryItem.cssVars.light['press-move']).toBe('2px')
    expect(registryItem.cssVars.theme['font-display']).toBe('"Instrument Serif", Georgia, serif')
    expect(registryItem.css['@utility elev-1']['--tw-shadow']).toBe('var(--elev-1)')
    const nightItem = compileTheme(night()).registryItem as any
    expect(nightItem.cssVars.dark.background).toBe('#17171A')
  })

  it('sounds are the record\'s recipe', () => {
    expect(compileTheme(dawn()).sounds).toEqual({ family: 'wood', pitch: 1050, brightness: 1, success: 'marimba', level: -12 })
    expect(compileTheme(garden()).sounds).toEqual({ family: 'bubble', pitch: 1500, brightness: 1, success: 'bell', level: -12 })
  })

  it('the same record compiles to the same bytes', () => {
    expect(compileTheme(garden()).css).toBe(compileTheme(garden()).css)
  })
})
