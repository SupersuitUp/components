// appTheme: an app's own few colours to every role the library paints with, by day and by night, with the approved depth
// (round 3 of the vibe check, "Looks too flat ... I'd like more dimension", 2026-12-01).
//
// A template app keeps five colours in its tailor file (page, ink, muted, accent, hairline). Until 2026-12-24 each
// template mapped them to the library's roles by hand; none set a depth variable, so every app drew flat, and four of the
// five had no dark look at all. This is that mapping once for all of them: five colours in, one stylesheet out.
//
// The night is worked out from the app's own colours, not from one shared black: the page takes the hue of the app's ink,
// so a teal app has a teal night and a rose app a rose one. An app may hand in its own night colours instead.
//
// It holds two promises an app's own colours often broke, by day and by night (test/theme/app.test.ts):
// - quiet text reads at 4.5 to 1 on the page AND on a card: `muted` is moved toward the ink only as far as it must be;
// - words on a filled button read at 4.5 to 1: an accent fill is deepened only as far as it must be.
// Quiet text also reads on a selected row (`--secondary`), an accent icon at 3 to 1 on its own ground, and a switch that
// is off can be seen: its track (`--track-off`) reads at 3 to 1 against the card, with the white thumb clear on it.
import { contrast, fromOklab, isHex, mixOklab, parseHex, toHex, toOklab, type RGBA } from './color.ts'

export interface AppColors {
  /** The page. #rrggbb, like every colour here. */
  bg: string
  ink: string
  muted: string
  accent: string
  hairline: string
  /** A raised surface. Default: the page lifted toward white by day, toward the ink by night. */
  card?: string
  /** The filled button. Default: the ink. */
  primary?: string
  danger?: string
}
export interface AppThemeOptions {
  /** The app's own CSS font families, such as `text: GeistSans.style.fontFamily` and `display: 'ui-serif, Georgia, serif'`.
   *  Each variable is written only when given. Without one, the parts draw in the library's own faces: a custom
   *  property cannot say `inherit` and mean the page's font, so an app that wants its own type passes it here. */
  display?: string
  text?: string
  displayWeight?: number
  /** 0 is flat, 1 is the approved depth. Default 1. At 0 nothing is raised: no sheen, no shadow, no ledge under a
   *  button, and a hairline where a card or a quiet button was lifted. */
  depth?: number
  /** Roles the app sets itself; they win, by day and by night. */
  roles?: Record<string, string | number>
}
export interface AppStylesheetOptions extends AppThemeOptions {
  /** The app's own night colours, all or some; the rest are worked out. `false`: this app has no night. */
  night?: Partial<AppColors> | false
}

/** The least contrast quiet text may have (WCAG AA, normal size). */
export const QUIET_TEXT = 4.5

const rgb = (c: string): RGBA => { if (!isHex(c)) throw new Error(`appTheme takes #rrggbb colours, not "${c}"`); return parseHex(c) }
const mix = (a: string, b: string, n: number) => toHex(mixOklab(rgb(a), rgb(b), n))
const ratio = (a: string, b: string) => contrast(rgb(a), rgb(b))
const channels = (c: string) => { const { r, g, b } = rgb(c); return `${r} ${g} ${b}` }
const isDark = (c: string) => ratio(c, '#FFFFFF') > ratio(c, '#000000')
const lch = (c: string): [number, number, number] => { const [l, a, b] = toOklab(rgb(c)); return [l, Math.hypot(a, b), Math.atan2(b, a)] }
const ofLch = (l: number, c: number, h: number) => toHex(fromOklab([l, c * Math.cos(h), c * Math.sin(h)]))

/** `color`, moved toward `ink` only as far as it must be to read on every one of `grounds`. */
export function readable(color: string, ink: string, grounds: string[], least = QUIET_TEXT): string {
  for (let n = 0; n <= 100; n += 2) {
    const c = n ? mix(color, ink, n) : toHex(rgb(color))
    if (grounds.every((g) => ratio(c, g) >= least)) return c
  }
  return toHex(rgb(ink))
}

/** `color` as a filled button: deepened only until `words` read on it. */
export function fillOf(color: string, words: string, least = QUIET_TEXT): string {
  for (let n = 0; n <= 60; n += 2) {
    const c = n ? mix(color, '#000000', n) : toHex(rgb(color))
    if (ratio(words, c) >= least) return c
  }
  return toHex(rgb(color))
}

/** The words on a filled shape: the page's own colour when it reads there, else white or the ink, whichever reads best. */
export function wordsOn(fill: string, bg: string, ink: string): string {
  if (ratio(bg, fill) >= QUIET_TEXT) return toHex(rgb(bg))
  return [bg, '#FFFFFF', ink].map((c) => toHex(rgb(c))).sort((a, b) => ratio(b, fill) - ratio(a, fill))[0]
}

/**
 * This app after dark. The page takes the ink's own hue (the accent's when the ink is a plain grey), deep but never
 * black; the ink becomes the page's paper; the accent keeps its hue and is lifted until it glows on the dark page.
 */
export function nightOf(c: AppColors, own: Partial<AppColors> = {}): AppColors {
  const [, inkC, inkH] = lch(c.ink), [, , accentH] = lch(c.accent), [, paperC, paperH] = lch(c.bg)
  const hue = inkC >= 0.012 ? inkH : accentH
  const chroma = Math.min(0.03, Math.max(0.012, inkC * 0.55))
  const bg = own.bg ?? ofLch(0.215, chroma, hue)
  const ink = own.ink ?? ofLch(0.945, Math.min(paperC, 0.018), paperH)
  const [aL, aC, aH] = lch(c.accent)
  return {
    bg, ink,
    muted: own.muted ?? ofLch(0.755, Math.min(0.022, chroma), paperH),
    accent: own.accent ?? ofLch(Math.max(aL, 0.745), Math.min(aC, 0.115), aH),
    hairline: own.hairline ?? ofLch(0.335, chroma * 1.05, hue),
    ...(own.card ? { card: own.card } : {}), ...(own.primary ? { primary: own.primary } : {}), ...(own.danger ? { danger: own.danger } : {}),
  }
}

/** The three lights behind a page: its accent's hue, that hue's neighbour a sixth of the way round the wheel, and its own
 *  paper lit up. Each is made at the page's own lightness, never mixed from the accent: a deep green stirred into paper is
 *  a grey, and light is never grey. By night they are embers, a little brighter than the dark page. */
function lightsOf(c: AppColors, dark: boolean): string[] {
  const [L] = lch(c.bg), [, aC, aH] = lch(c.accent)
  const near = aH + (Math.cos(aH) >= 0 ? 1 : -1) * (Math.PI / 3.4)
  const at = (step: number, chroma: number, hue: number) => ofLch(L + (dark ? step : -step), Math.min(aC * 0.42, chroma), hue)
  return [at(dark ? 0.1 : 0.036, dark ? 0.056 : 0.044, aH), at(dark ? 0.078 : 0.024, dark ? 0.044 : 0.032, near), dark ? mix(c.bg, c.ink, 6) : mix(c.bg, '#FFFFFF', 85)]
}

/** Every variable the library reads, for one look. Day or night is read from the page's own colour. */
export function appThemeVars(c: AppColors, o: AppThemeOptions = {}): Record<string, string | number> {
  const dark = isDark(c.bg)
  const depth = o.depth ?? 1
  const card = c.card ?? (dark ? mix(c.bg, c.ink, 6.5) : mix(c.bg, '#FFFFFF', 72))
  const raised = dark ? mix(c.bg, c.ink, 13) : mix(c.bg, '#FFFFFF', 86)
  const fill = dark ? mix(c.bg, c.ink, 11) : c.hairline
  const primary = c.primary ?? c.ink
  const secondary = mix(c.bg, c.accent, dark ? 20 : 13), iconGround = mix(card, c.accent, dark ? 17 : 14)
  // The soft light behind the page (src/backdrop): the accent, its warmer neighbour, and the page's own paper lit up. Text
  // stands straight on it, so every colour a person reads is measured on each light as well as on the page.
  const depthless = (o.depth ?? 1) <= 0
  const lights = depthless ? [] : lightsOf(c, dark), grounds = [c.bg, card, ...lights]
  const muted = readable(c.muted, c.ink, [...grounds, fill, secondary])
  const border = dark ? mix(c.bg, c.ink, 15) : toHex(rgb(c.hairline))
  const input = dark ? mix(c.bg, c.ink, 28) : mix(c.hairline, c.ink, 18)
  // Deepened a little, the accent takes light words; one so light that it would turn muddy keeps itself and takes the ink.
  const deep = fillOf(c.accent, '#FFFFFF')
  const accentFill = dark || (lch(c.accent)[0] - lch(deep)[0] > 0.07 && ratio(c.ink, c.accent) >= QUIET_TEXT) ? toHex(rgb(c.accent)) : deep
  const switchOn = fillOf(accentFill, '#FFFFFF', 3)
  const sheen = dark ? c.ink : '#FFFFFF'
  const n = (v: number) => Math.round(v * depth * 1000) / 1000
  const s = (v: number) => (dark ? `rgb(0 0 0 / ${Math.min(0.85, n(v * 2.2))})` : `rgb(${channels(c.ink)} / ${n(v)})`)
  // On a dark page a shadow barely shows, so what is raised is lighter and carries a thin light edge.
  const ring = dark ? `0 0 0 1px rgb(${channels(c.ink)} / 0.09)` : `0 0 0 1px ${s(0.09)}`
  // Flat (depth 0): what was raised keeps one hairline, and a button has no ledge to stand on.
  const flat = depth <= 0, edge = `0 0 0 1px ${border}`, ledge = `${Math.round(2 * depth * 100) / 100}px`
  const top = dark ? `inset 0 1px 0 rgb(${channels(c.ink)} / ${n(0.1)})` : `inset 0 1px 0 rgb(255 255 255 / ${n(0.85)})`
  return {
    '--background': toHex(rgb(c.bg)), '--foreground': toHex(rgb(c.ink)), '--card': card, '--card-foreground': toHex(rgb(c.ink)),
    '--popover': dark ? mix(c.bg, c.ink, 8.5) : card, '--popover-foreground': toHex(rgb(c.ink)), '--raised': raised,
    '--muted-foreground': muted, '--placeholder': muted, '--border': border,
    '--input': input, '--track-off': readable(input, c.ink, [card], 3), '--muted': fill, '--skeleton': fill,
    '--secondary': secondary, '--secondary-foreground': toHex(rgb(c.ink)),
    '--icon-ground': iconGround,
    '--accent-ink': readable(c.accent, c.ink, [...grounds, iconGround], 3), '--accent-text': readable(c.accent, c.ink, grounds),
    '--primary': primary, '--primary-foreground': wordsOn(primary, c.bg, c.ink), '--ring': readable(c.accent, c.ink, grounds, 3),
    '--accent-fill': accentFill, '--accent-foreground': wordsOn(accentFill, c.bg, c.ink),
    // A switch that is on. Its dot is white by day and by night, so a track too pale for it is deepened until the dot
    // shows. A dark dot on a pale track, which the night once had, reads as a switch that is off.
    '--switch-on': switchOn, '--switch-dot-on': ratio('#FFFFFF', switchOn) >= 3 ? '#FFFFFF' : wordsOn(switchOn, c.bg, c.ink),
    '--destructive': readable(c.danger ?? (dark ? '#F2A49B' : '#A33327'), c.ink, grounds),
    '--scrim': dark ? 'rgb(0 0 0 / 0.6)' : `rgb(${channels(c.ink)} / 0.36)`,
    '--field': dark ? mix(c.bg, c.ink, 4) : '#FFFFFF', '--print': dark ? mix(c.ink, c.bg, 9) : '#FFFFFF',
    '--light-1': lights[0] ?? 'transparent', '--light-2': lights[1] ?? 'transparent', '--light-3': lights[2] ?? 'transparent',
    ...(o.display ? { '--font-display': withFigures(o.display) } : {}), ...(o.text ? { '--font-text': o.text } : {}), '--display-weight': o.displayWeight ?? 500,
    // The approved depth, in this app's own shade.
    ...(flat ? { '--elev-1': edge, '--elev-2': edge, '--elev-3': edge, '--btn-primary': 'none', '--btn-accent': 'none', '--btn-quiet': edge, '--press': edge, '--well': `inset ${edge}` } : {
    '--elev-1': `${top}, ${ring}, 0 2px 4px ${s(0.05)}, 0 14px 30px -14px ${s(0.24)}`,
    '--elev-2': `${top}, ${ring}, 0 4px 8px -2px ${s(0.1)}, 0 22px 44px -16px ${s(0.32)}`,
    '--elev-3': `${top}, ${ring}, 0 8px 16px -6px ${s(0.18)}, 0 30px 64px -12px ${s(0.4)}`,
    '--btn-primary': `inset 0 1px 0 rgb(255 255 255 / ${n(dark ? 0.6 : 0.22)}), 0 ${ledge} 0 ${mix(primary, '#000000', (dark ? 34 : 45) * depth)}, 0 8px 16px -6px ${dark ? s(0.3) : `rgb(${channels(primary)} / ${n(0.4)})`}`,
    '--btn-accent': `inset 0 1px 0 rgb(255 255 255 / ${n(0.3)}), 0 ${ledge} 0 ${mix(accentFill, '#000000', 34 * depth)}, 0 8px 18px -6px rgb(${channels(accentFill)} / ${n(dark ? 0.3 : 0.45)})`,
    '--btn-quiet': `${top}, ${ring}, 0 ${ledge} 0 ${dark ? mix(c.bg, '#000000', 45) : mix(c.hairline, c.ink, 16)}, 0 6px 12px -6px ${s(0.18)}`,
    '--press': `inset 0 2px 5px ${s(0.24)}, ${ring}`,
    '--well': `inset 0 1px 3px ${s(0.13)}, ${ring}` }),
    '--press-move': depth ? '2px' : '0px',
    '--sheen-surface': depth ? `linear-gradient(180deg, ${mix(card, sheen, dark ? 3 : 60)}, ${card} 75%)` : 'none',
    '--sheen-primary': depth ? `linear-gradient(180deg, ${mix(primary, '#FFFFFF', 15)}, ${primary} 60%)` : 'none',
    '--sheen-accent': depth ? `linear-gradient(180deg, ${mix(accentFill, '#FFFFFF', 14)}, ${accentFill} 60%)` : 'none',
    '--sheen-quiet': depth ? `linear-gradient(180deg, ${mix(raised, sheen, dark ? 4 : 70)}, ${raised} 60%)` : 'none',
    ...o.roles,
  }
}

/** Georgia, the serif most screens fall back to, has only old-style figures: its 0 reads as the letter o and its 1 as a
 *  capital I ("o of 6", "Dec Io"). So wherever a family falls back to it, the ten digits alone come from a serif with
 *  full-height ones that is already on the device. Everything but the digits stays Georgia. */
const FIGURES = '"App Figures"'
const FIGURES_FACE = `@font-face{font-family:${FIGURES};src:local("Charter Roman"),local("Charter-Roman"),local("Charter"),local("Cambria"),local("Noto Serif"),local("Times New Roman");unicode-range:U+30-39}`
const withFigures = (family: string) => (family.includes(FIGURES) ? family : family.replace(/(^|,\s*)(["']?)Georgia\2(?=\s*(,|$))/, `$1${FIGURES}, Georgia`))

const rule = (vars: Record<string, string | number>, scheme: 'light' | 'dark') =>
  `${Object.entries(vars).map(([k, v]) => `${k}:${v}`).join(';')};color-scheme:${scheme}`

/**
 * The whole look as CSS, for the first <style> in an app's <head>: the day on :root, and the night twice, once for a phone
 * in dark mode and once for a person who chose Dark (`data-appearance` on <html>, src/appearance). It needs no script to
 * follow the phone, so the first paint is already right.
 */
export function appTheme(c: AppColors, o: AppStylesheetOptions = {}): string {
  const { night, ...rest } = o
  const vars = appThemeVars(c, rest)
  const face = String(vars['--font-display'] ?? '').includes(FIGURES) ? FIGURES_FACE : ''
  const day = `${face}:root{${rule(vars, isDark(c.bg) ? 'dark' : 'light')}}`
  if (night === false) return day
  const dark = rule(appThemeVars(nightOf(c, night), rest), 'dark')
  return `${day}@media (prefers-color-scheme:dark){:root:not([data-appearance="light"]){${dark}}}:root[data-appearance="dark"]{${dark}}`
}
