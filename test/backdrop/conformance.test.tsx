// The backdrop (specs/backdrop/SPEC.md): soft light behind a whole app, in the app's own colours, that drifts so slowly
// a person feels it more than sees it. What must hold: it is never in anyone's way (not read out, not touched, behind
// everything), it moves only by transform, it stands still for a person who asked for less motion, it never prints, and
// no words on the page read worse because of it, wherever the light has drifted.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Backdrop } from '../../src/backdrop/index.js'
import { appTheme, appThemeVars, nightOf, type AppColors } from '../../src/theme/app.js'
import { contrast, parseHex, toHex } from '../../src/theme/color.js'

const css = () => readFileSync(resolve(__dirname, '../../src/backdrop/styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
const shell = () => readFileSync(resolve(__dirname, '../../src/app-shell/styles.css'), 'utf8')
const apps: Record<string, AppColors> = {
  terracotta: { bg: '#FBF7F2', ink: '#2B2320', muted: '#8A7F78', accent: '#D9825B', hairline: '#EFE7DE' },
  fern: { bg: '#F6F4EE', ink: '#1F2422', muted: '#7C817E', accent: '#2F6B5A', hairline: '#E8E4DA' },
  lagoon: { bg: '#FDF6DD', ink: '#1E4E5A', muted: '#55767C', accent: '#A63D4E', hairline: '#EBCFCB' },
  rose: { bg: '#FAF7F2', ink: '#1F1A17', muted: '#8A7F76', accent: '#E0566B', hairline: '#E8E1D8' },
  island: { bg: '#F5F8F7', ink: '#1E2B2F', muted: '#7A8B8E', accent: '#3E8A7E', hairline: '#E1EAE8' },
}
const looks = Object.entries(apps).flatMap(([id, c]) => [[`${id} by day`, c], [`${id} by night`, nightOf(c)]] as [string, AppColors][])
const LIGHTS = ['--light-1', '--light-2', '--light-3']

it('by night the light can be seen: a brown page is not one flat brown', () => {
  for (const [name, c] of looks.filter(([n]) => n.endsWith('by night'))) {
    const v = appThemeVars(c)
    expect(contrast(v['--light-1'], v['--background']), name).toBeGreaterThanOrEqual(1.3)
    expect(contrast(v['--light-2'], v['--background']), name).toBeGreaterThanOrEqual(1.2)
  }
})

describe('it is never in the way', () => {
  it('is not read out, holds nothing, and can be drawn by a server', () => {
    const { container } = render(<Backdrop />)
    const el = container.firstElementChild as HTMLElement
    expect(el.className).toBe('ss-backdrop')
    expect(el.getAttribute('aria-hidden')).toBe('true')
    expect(el.textContent).toBe('')
    expect(readFileSync(resolve(__dirname, '../../src/backdrop/backdrop.tsx'), 'utf8')).not.toMatch(/use client|useEffect|useState/)
  })
  it('stands behind everything, takes no tap, and is not printed', () => {
    const root = /\.ss-backdrop \{([^}]*)\}/.exec(css())![1]
    expect(root).toMatch(/position: fixed/); expect(root).toMatch(/z-index: -1/); expect(root).toMatch(/pointer-events: none/); expect(root).toMatch(/overflow: hidden/)
    expect(css()).toMatch(/@media print \{ \.ss-backdrop \{ display: none; \} \}/)
  })
  it('the shell lets it through, and keeps its own page colour where there is no backdrop', () => {
    expect(shell()).toMatch(/body:has\(\.ss-backdrop\) \.ss-shell \{ background: transparent; \}/)
    expect(shell()).toMatch(/background: var\(--background, #F3E5D5\)/)
  })
})

describe('it moves gently, and only when it may', () => {
  it('moves by transform alone, over at least 40 seconds, there and back', () => {
    const frames = [...css().matchAll(/@keyframes [\w-]+ \{((?:[^{}]*\{[^}]*\})*)\s*\}/g)]
    expect(frames.length).toBeGreaterThanOrEqual(2)
    for (const [, body] of frames) for (const [, decl] of body.matchAll(/\{([^}]*)\}/g)) expect(decl.trim()).toMatch(/^transform: [^;]+;?$/)
    const runs = [...css().matchAll(/animation: ([^;]+);/g)].map((m) => m[1]).filter((a) => a !== 'none')
    expect(runs.length).toBeGreaterThanOrEqual(2)
    for (const a of runs) { expect(Number(/(\d+)s/.exec(a)![1])).toBeGreaterThanOrEqual(40); expect(a).toMatch(/ease-in-out infinite alternate/) }
  })
  it('the edge of a light never slides into the window, however narrow it is', () => {
    const past = Number(/\.ss-backdrop > i \{[^}]*inset: -(\d+)%/.exec(css())![1]) // how far each light reaches past the window, in hundredths of it
    const wide = (100 + 2 * past) / 100 // a translate in % is of the light itself, which is wider than the window
    expect(css()).not.toMatch(/rotate/) // a turn moves an edge by the window's other side, which a narrow phone has no room for
    const moves = [...css().matchAll(/translate3d\((-?[\d.]+)%, (-?[\d.]+)%, 0\) scale\(([\d.]+)\)/g)]
    expect(moves.length).toBe(4)
    for (const [, x, y, k] of moves) { expect(Number(k)).toBeGreaterThanOrEqual(1); for (const d of [x, y]) expect(Math.abs(Number(d)) * wide).toBeLessThan(past) }
  })
  it('stands still for a person who asked for less motion', () => {
    expect(css()).toMatch(/@media \(prefers-reduced-motion: reduce\) \{ [^}]*animation: none;/)
  })
  it('never blurs or blends, which a phone would pay for on every frame', () => {
    expect(css()).not.toMatch(/filter:|mix-blend-mode/)
  })
})

describe.each(looks)('no words read worse: %s', (_name, c) => {
  const v = appThemeVars(c) as Record<string, string>
  // Everywhere the light can be: any share of each of the three over the page, however they cross.
  const grounds: string[] = []
  const bg = parseHex(v['--background'])
  for (let a = 0; a <= 4; a++) for (let b = 0; b <= 4; b++) for (let d = 0; d <= 4; d++) {
    let at = { r: bg.r, g: bg.g, b: bg.b }
    ;[a, b, d].forEach((n, i) => { const l = parseHex(v[LIGHTS[i]]), k = n / 4; at = { r: at.r + (l.r - at.r) * k, g: at.g + (l.g - at.g) * k, b: at.b + (l.b - at.b) * k } })
    grounds.push(toHex(at))
  }
  const worst = (role: string) => Math.min(...grounds.map((g) => contrast(v[role], g)))
  it('the words, quiet text, accent text and a problem read at 4.5 to 1, a mark and a focus ring at 3 to 1', () => {
    for (const role of ['--foreground', '--muted-foreground', '--accent-text', '--destructive']) expect(worst(role), role).toBeGreaterThanOrEqual(4.45)
    for (const role of ['--accent-ink', '--ring']) expect(worst(role), role).toBeGreaterThanOrEqual(2.95)
  })
  it('it can be seen, and stays soft', () => {
    const steps = LIGHTS.map((l) => contrast(v[l], v['--background']))
    expect(Math.max(...steps)).toBeGreaterThan(1.05)
    expect(Math.max(...steps)).toBeLessThan(1.45)
  })
})

it('an app may turn it off or set its own light, and a flat app has none', () => {
  expect(appThemeVars(apps.fern, { roles: { '--light-1': 'transparent' } })['--light-1']).toBe('transparent')
  expect(appTheme(apps.fern)).toContain('--light-1:')
  for (const l of LIGHTS) expect(appThemeVars(apps.fern, { depth: 0 })[l]).toBe('transparent')
})
