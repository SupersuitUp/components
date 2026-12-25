// appTheme (src/theme/app.ts): five of an app's own colours in, every colour role and the approved depth out, by day and
// by night. What a person meets is whether they can read the words, so this measures that for five sample apps (the ones
// in demo/app-look/main.tsx): quiet text, the words on every button, and the accent used as text all read at 4.5 to 1,
// by day and by night; each app's night is dark and still its own colour; and the stylesheet follows the phone with no
// script, and a person's own choice with one attribute.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { QUIET_TEXT, appTheme, appThemeVars, fillOf, nightOf, readable, wordsOn, type AppColors } from '../../src/theme/app.js'
import { contrast, parseHex, toOklab } from '../../src/theme/color.js'

const apps: Record<string, AppColors> = {
  terracotta: { bg: '#FBF7F2', ink: '#2B2320', muted: '#8A7F78', accent: '#D9825B', hairline: '#EFE7DE' },
  fern: { bg: '#F6F4EE', ink: '#1F2422', muted: '#7C817E', accent: '#2F6B5A', hairline: '#E8E4DA' },
  lagoon: { bg: '#FDF6DD', ink: '#1E4E5A', muted: '#55767C', accent: '#A63D4E', hairline: '#EBCFCB' },
  rose: { bg: '#FAF7F2', ink: '#1F1A17', muted: '#8A7F76', accent: '#E0566B', hairline: '#E8E1D8' },
  island: { bg: '#F5F8F7', ink: '#1E2B2F', muted: '#7A8B8E', accent: '#3E8A7E', hairline: '#E1EAE8' },
}
const looks = Object.entries(apps).flatMap(([id, c]) => [[`${id} by day`, c], [`${id} by night`, nightOf(c)]] as [string, AppColors][])
const vars = (c: AppColors) => appThemeVars(c) as Record<string, string>
const lch = (hex: string) => { const [l, a, b] = toOklab(parseHex(hex)); return { l, c: Math.hypot(a, b), h: (Math.atan2(b, a) * 180) / Math.PI } }
const hueGap = (a: number, b: number) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d }
const HEX = /^#[0-9A-F]{6}$/

it('by day every app\'s switch keeps a white dot: a track too pale for it is deepened as far as it must be, and no more', () => {
  const day = vars(apps.terracotta)
  expect(day['--switch-dot-on']).toBe('#FFFFFF')
  expect(day['--switch-on']).not.toBe(day['--accent-fill'])
  expect(contrast(day['--switch-on'], '#FFFFFF')).toBeLessThan(3.2)
  expect(vars(apps.fern)['--switch-on']).toBe(vars(apps.fern)['--accent-fill'])
})

it('at night a switch that is on keeps its white dot too: a dark dot on a pale track reads as off', () => {
  for (const [name, c] of Object.entries(apps)) {
    const night = appThemeVars(nightOf(c)) as Record<string, string>
    expect(night['--switch-dot-on'], name).toBe('#FFFFFF')
    expect(contrast(night['--switch-on'], '#FFFFFF'), name).toBeGreaterThanOrEqual(3)
    expect(contrast(night['--switch-on'], night['--card']), `${name}: the track on a card`).toBeGreaterThanOrEqual(2.5)
  }
})

it('Georgia has only old figures, where 0 reads as the letter o: its digits come from a serif with full-height ones', () => {
  const css = appTheme(apps.fern, { display: 'ui-serif, Georgia, serif' })
  expect(css).toContain('--font-display:ui-serif, "App Figures", Georgia, serif')
  expect(css.match(/@font-face/g)).toHaveLength(1)
  expect(css).toMatch(/@font-face\{font-family:"App Figures";src:local\("Charter Roman"\)[^}]*unicode-range:U\+30-39/)
  // An app that names its own face first keeps it whole, and one without Georgia pays nothing.
  expect(appTheme(apps.fern, { display: 'Fraunces, serif' })).not.toContain('App Figures')
  expect(appTheme(apps.fern)).not.toContain('@font-face')
  expect(appThemeVars(apps.fern, { display: '"App Figures", Georgia' })['--font-display']).toBe('"App Figures", Georgia')
})

it('the demo still draws these five apps, so the pictures and this test measure the same colours', () => {
  const demo = readFileSync(resolve(__dirname, '../../demo/app-look/main.tsx'), 'utf8')
  for (const [id, c] of Object.entries(apps)) {
    expect(demo, id).toContain(`id: '${id}'`)
    expect(demo, id).toContain(`bg: '${c.bg}', ink: '${c.ink}', muted: '${c.muted}', accent: '${c.accent}', hairline: '${c.hairline}'`)
  }
})

describe.each(looks)('%s', (_name, c) => {
  const v = vars(c)

  it('every colour role is a plain colour', () => {
    for (const role of ['--background', '--foreground', '--card', '--popover', '--raised', '--muted', '--muted-foreground', '--placeholder', '--border', '--input',
      '--secondary', '--icon-ground', '--accent-ink', '--accent-text', '--primary', '--primary-foreground', '--accent-fill', '--accent-foreground', '--destructive', '--ring', '--field', '--print']) {
      expect(v[role], role).toMatch(HEX)
    }
  })

  it('quiet text reads at 4.5 to 1 on the page, on a card, on a filled ground and on a selected row', () => {
    expect(QUIET_TEXT).toBe(4.5)
    for (const ground of ['--background', '--card', '--muted', '--secondary']) {
      expect(contrast(v['--muted-foreground'], v[ground]), `quiet text on ${ground}`).toBeGreaterThanOrEqual(4.5)
      expect(contrast(v['--placeholder'], v[ground]), `a placeholder on ${ground}`).toBeGreaterThanOrEqual(4.5)
    }
    expect(contrast(v['--muted-foreground'], v['--raised']), 'quiet text on a raised button').toBeGreaterThanOrEqual(4.5)
    expect(contrast(v['--muted-foreground'], v['--popover']), 'quiet text in a menu').toBeGreaterThanOrEqual(4.5)
  })

  it('the words read at 4.5 to 1 on the page, on a card, on a filled ground and on a selected row', () => {
    for (const ground of ['--background', '--card', '--muted', '--raised', '--popover', '--secondary', '--field']) {
      expect(contrast(v['--foreground'], v[ground]), `words on ${ground}`).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('the dot of a switch that is on stands out from its track at 3 to 1, by day and by night', () => {
    expect(contrast(v['--switch-dot-on'], v['--switch-on'])).toBeGreaterThanOrEqual(3)
  })

  it('the words on every filled button read at 4.5 to 1', () => {
    expect(contrast(v['--primary-foreground'], v['--primary']), 'the main button').toBeGreaterThanOrEqual(4.5)
    expect(contrast(v['--accent-foreground'], v['--accent-fill']), 'the accent button').toBeGreaterThanOrEqual(4.5)
    expect(contrast(v['--foreground'], v['--raised']), 'the second button').toBeGreaterThanOrEqual(4.5)
    expect(contrast(v['--destructive'], v['--raised']), 'the danger button').toBeGreaterThanOrEqual(4.5)
    expect(contrast(v['--muted-foreground'], v['--muted']), 'a button that cannot be pressed yet').toBeGreaterThanOrEqual(4.5)
  })

  it('the accent used as text reads at 4.5 to 1 on the page and on a card; as a mark it keeps 3 to 1', () => {
    for (const ground of ['--background', '--card']) {
      expect(contrast(v['--accent-text'], v[ground]), `accent text on ${ground}`).toBeGreaterThanOrEqual(4.5)
      expect(contrast(v['--accent-ink'], v[ground]), `an accent mark on ${ground}`).toBeGreaterThanOrEqual(3)
      expect(contrast(v['--ring'], v[ground]), `the focus ring on ${ground}`).toBeGreaterThanOrEqual(3)
    }
  })

  it('an accent icon reads at 3 to 1 on its own ground', () => {
    expect(contrast(v['--accent-ink'], v['--icon-ground'])).toBeGreaterThanOrEqual(3)
  })

  it('the off switch can be seen: its track reads at 3 to 1 against the card, and the white thumb at 3 to 1 on the track', () => {
    expect(v['--track-off']).toMatch(HEX)
    expect(contrast(v['--track-off'], v['--card']), 'track on card').toBeGreaterThanOrEqual(3)
    expect(contrast('#FFFFFF', v['--track-off']), 'thumb on track').toBeGreaterThanOrEqual(3)
  })

  it('a warning in the danger colour reads at 4.5 to 1 on the page and on a card', () => {
    for (const ground of ['--background', '--card']) expect(contrast(v['--destructive'], v[ground]), ground).toBeGreaterThanOrEqual(4.5)
  })

  it('carries the approved depth: three heights, three buttons, the press, the well and four sheens', () => {
    for (const role of ['--elev-1', '--elev-2', '--elev-3', '--btn-primary', '--btn-accent', '--btn-quiet', '--press', '--well']) expect(String(v[role]), role).toMatch(/\d+px/)
    for (const role of ['--sheen-surface', '--sheen-primary', '--sheen-accent', '--sheen-quiet']) expect(String(v[role]), role).toMatch(/^linear-gradient\(/)
    expect(v['--press-move']).toBe('2px')
  })
})

describe.each(Object.entries(apps))('the night of %s', (_id, c) => {
  const night = nightOf(c), page = lch(night.bg), ink = lch(c.ink), accent = lch(c.accent)

  it('the page is dark, and never black', () => {
    expect(contrast(night.bg, '#FFFFFF')).toBeGreaterThan(contrast(night.bg, '#000000'))
    expect(page.l).toBeLessThan(0.3)
    expect(page.l).toBeGreaterThan(0.15)
    expect(night.bg).not.toBe('#000000')
    expect(appThemeVars(night)['--scrim']).toBe('rgb(0 0 0 / 0.6)')
  })

  it('the page keeps the hue family of its app: the ink\'s hue, or the accent\'s when the ink is a plain grey', () => {
    const own = ink.c >= 0.012 ? ink.h : accent.h
    expect(page.c, 'it has a colour of its own').toBeGreaterThan(0.008)
    expect(hueGap(page.h, own), `page ${page.h.toFixed(0)}, app ${own.toFixed(0)}`).toBeLessThan(20)
  })

  it('the ink becomes light, and the accent keeps its hue and lifts', () => {
    expect(lch(night.ink).l).toBeGreaterThan(0.9)
    expect(hueGap(lch(night.accent).h, accent.h)).toBeLessThan(8)
    expect(lch(night.accent).l).toBeGreaterThanOrEqual(Math.min(0.74, accent.l))
    expect(contrast(night.accent, night.bg)).toBeGreaterThanOrEqual(4.5)
  })

  it('what is raised is lighter than the page, because a shadow barely shows on a dark page', () => {
    const v = vars(night)
    expect(lch(v['--card']).l).toBeGreaterThan(page.l)
    expect(lch(v['--raised']).l).toBeGreaterThan(lch(v['--card']).l)
  })
})

describe('the night of two apps is not one shared black', () => {
  it('five apps have five different night pages', () => {
    expect(new Set(Object.values(apps).map((c) => nightOf(c).bg)).size).toBe(5)
  })

  it('an app may hand in its own night colours, all or some; the rest are worked out', () => {
    const own = nightOf(apps.fern, { bg: '#101418', accent: '#9AD0C2', card: '#1A2026' })
    expect(own.bg).toBe('#101418')
    expect(own.accent).toBe('#9AD0C2')
    expect(own.card).toBe('#1A2026')
    expect(own.ink).toBe(nightOf(apps.fern).ink)
    expect(vars(own)['--card']).toBe('#1A2026')
  })
})

describe('appTheme, the stylesheet', () => {
  const sheet = appTheme(apps.fern)
  const day = /^:root\{([^}]*)\}/.exec(sheet)?.[1] ?? ''
  const system = /@media \(prefers-color-scheme:dark\)\{:root:not\(\[data-appearance="light"\]\)\{([^}]*)\}\}/.exec(sheet)?.[1] ?? ''
  const picked = /\}:root\[data-appearance="dark"\]\{([^}]*)\}$/.exec(sheet)?.[1] ?? ''
  const read = (block: string, role: string) => new RegExp(`(?:^|;)${role}:([^;]*)`).exec(block)?.[1]

  it('emits the day on :root, marked light', () => {
    expect(read(day, '--background')).toBe('#F6F4EE')
    expect(read(day, '--foreground')).toBe('#1F2422')
    expect(read(day, 'color-scheme')).toBe('light')
  })

  it('emits the night for a phone in dark mode, unless the person chose Light, with no script needed', () => {
    expect(read(system, '--background')).toBe(nightOf(apps.fern).bg)
    expect(read(system, 'color-scheme')).toBe('dark')
  })

  it('emits the same night for a person who chose Dark', () => {
    expect(picked.length).toBeGreaterThan(0)
    expect(picked).toBe(system)
  })

  it('emits every role in all three, so nothing from the day shows through at night', () => {
    const roles = Object.keys(appThemeVars(apps.fern))
    expect(roles.length).toBeGreaterThan(40)
    for (const block of [day, system, picked]) for (const role of roles) expect(read(block, role), role).toBeDefined()
  })

  it('`night: false` emits the day only', () => {
    const only = appTheme(apps.fern, { night: false })
    expect(only).toBe(`:root{${day}}`)
    expect(only).not.toContain('@media')
    expect(only).not.toContain('data-appearance')
  })

  it('an app\'s own night colours reach both night rules', () => {
    const own = appTheme(apps.fern, { night: { bg: '#101418' } })
    expect(own.match(/--background:#101418/g)).toHaveLength(2)
    expect(own.startsWith(`:root{${day}}`)).toBe(true)
  })

  it('an app whose own page is dark is marked dark by day too', () => {
    expect(appTheme(nightOf(apps.rose), { night: false })).toMatch(/color-scheme:dark\}$/)
  })

  it('a font variable is written only when the app passes its own family, and never as `inherit`', () => {
    // `inherit` on a custom property at :root is not a font: every part would fall back to the library's own type.
    const none = appTheme(apps.fern)
    expect(none).not.toContain('--font-display')
    expect(none).not.toContain('--font-text')
    expect(none).not.toMatch(/--font-[a-z]+:inherit/)
    const own = appTheme(apps.fern, { display: 'ui-serif, Georgia, serif', text: '"Geist", system-ui, sans-serif', displayWeight: 400 })
    expect(own.match(/--font-display:ui-serif, "App Figures", Georgia, serif/g)).toHaveLength(3)
    expect(own.match(/--font-text:"Geist", system-ui, sans-serif/g)).toHaveLength(3)
    expect(own.match(/--display-weight:400/g)).toHaveLength(3)
    const textOnly = appThemeVars(apps.fern, { text: 'system-ui' })
    expect(textOnly['--font-text']).toBe('system-ui')
    expect('--font-display' in textOnly).toBe(false)
  })

  it('roles the app sets win, by day and by night', () => {
    expect(appTheme(apps.fern, { roles: { '--ring': '#123456' } }).match(/--ring:#123456/g)).toHaveLength(3)
  })

  it.each([['by day', apps.fern], ['by night', nightOf(apps.fern)]] as [string, AppColors][])('depth 0 is truly flat %s: no sheen, no ledge, no shadow, and a hairline where a thing was raised', (_when, c) => {
    const flat = appThemeVars(c, { depth: 0 }) as Record<string, string>
    const edge = `0 0 0 1px ${flat['--border']}`
    for (const role of ['--sheen-surface', '--sheen-primary', '--sheen-accent', '--sheen-quiet']) expect(flat[role], role).toBe('none')
    expect(flat['--press-move']).toBe('0px')
    for (const role of ['--elev-1', '--elev-2', '--elev-3', '--btn-quiet', '--press']) expect(flat[role], role).toBe(edge)
    expect(flat['--well']).toBe(`inset ${edge}`)
    for (const role of ['--btn-primary', '--btn-accent']) expect(flat[role], role).toBe('none')
    expect(flat['--background']).toBe(vars(c)['--background'])
  })

  it('half depth has half the ledge', () => {
    expect(String(appThemeVars(apps.fern, { depth: 0.5 })['--btn-quiet'])).toMatch(/, 0 1px 0 #/)
    expect(String(appThemeVars(apps.fern)['--btn-quiet'])).toMatch(/, 0 2px 0 #/)
  })

  it('a colour that is not #rrggbb is refused in words a person can act on', () => {
    expect(() => appTheme({ ...apps.fern, accent: 'teal' })).toThrow('appTheme takes #rrggbb colours, not "teal"')
  })
})

describe('the three helpers', () => {
  it('readable: a colour that already reads is left alone; one that does not moves toward the ink only as far as it must', () => {
    expect(readable('#1F2422', '#000000', ['#FFFFFF'])).toBe('#1F2422')
    const moved = readable('#B8B8B8', '#111111', ['#FFFFFF', '#F2F2F2'])
    expect(contrast(moved, '#FFFFFF')).toBeGreaterThanOrEqual(4.5)
    expect(contrast(moved, '#F2F2F2')).toBeGreaterThanOrEqual(4.5)
    expect(contrast(moved, '#F2F2F2'), 'no further than it must').toBeLessThan(5.2)
    expect(contrast(readable('#B8B8B8', '#111111', ['#FFFFFF'], 3), '#FFFFFF')).toBeLessThan(4.5)
  })

  it('fillOf: a fill is deepened only until its words read', () => {
    expect(fillOf('#2F6B5A', '#FFFFFF')).toBe('#2F6B5A')
    const deep = fillOf('#E0566B', '#FFFFFF')
    expect(deep).not.toBe('#E0566B')
    expect(contrast('#FFFFFF', deep)).toBeGreaterThanOrEqual(4.5)
    expect(contrast('#FFFFFF', deep)).toBeLessThan(5.2)
  })

  it('wordsOn: the page\'s own colour when it reads on the fill, else white or the ink, whichever reads best', () => {
    expect(wordsOn('#1F2422', '#F6F4EE', '#1F2422')).toBe('#F6F4EE')
    expect(wordsOn('#D9825B', '#FBF7F2', '#2B2320')).toBe('#2B2320')
    expect(wordsOn('#C84C5F', '#FAF7F2', '#1F1A17')).toBe('#FFFFFF')
  })
})

it('white letters read at 4.5 to 1 on each of the eight face colours', () => {
  const css = readFileSync(resolve(__dirname, '../../src/face/styles.css'), 'utf8')
  const tones = [...css.matchAll(/\.ss-face\[data-tone="\d"\] \{ --ss-tone: (#[0-9A-Fa-f]{6}); \}/g)].map((m) => m[1])
  expect(tones).toHaveLength(8)
  expect(new Set(tones).size).toBe(8)
  for (const hex of tones) expect(contrast('#FFFFFF', hex), hex).toBeGreaterThanOrEqual(4.5)
})
