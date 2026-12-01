// brand-theme/v1: everything a screen needs to look and sound like one brand.
// The format is specs/brand-theme/v1/SPEC.md. This file is its validator.
import { contrast, isHex, resolveColor, type RGBA } from './color.ts'

export const FORMAT = 'brand-theme/v1'

/** The 19 shadcn roles. */
export const SHADCN_ROLES = [
  'background', 'foreground', 'card', 'card-foreground', 'popover', 'popover-foreground',
  'primary', 'primary-foreground', 'secondary', 'secondary-foreground', 'muted', 'muted-foreground',
  'accent', 'accent-foreground', 'destructive', 'border', 'input', 'ring', 'destructive-foreground',
] as const
/** Our 10 extra roles. */
export const EXTRA_ROLES = [
  'field', 'raised', 'skeleton', 'scrim', 'placeholder', 'accent-ink', 'rec', 'rec-text', 'on-rec', 'eyebrow',
] as const
export const COLOR_ROLES = [...SHADCN_ROLES, ...EXTRA_ROLES] as const
export type ColorRole = (typeof COLOR_ROLES)[number]

/** Text roles and the grounds they must read on, at 4.5 or more. */
export const TEXT_PAIRS: ReadonlyArray<[ColorRole, ColorRole]> = [
  ['foreground', 'background'],
  ['card-foreground', 'card'],
  ['popover-foreground', 'popover'],
  ['primary-foreground', 'primary'],
  ['secondary-foreground', 'secondary'],
  ['muted-foreground', 'muted'],
  ['muted-foreground', 'background'],
  ['muted-foreground', 'card'],
  ['accent-foreground', 'accent'],
  ['rec-text', 'background'],
]

export const SOUND_FAMILIES = ['wood', 'bubble'] as const
export const SUCCESS_VOICES = ['marimba', 'bell'] as const

export type BrandTheme = {
  format: typeof FORMAT
  id: string
  name: string
  essence: string
  ground: 'light' | 'dark'
  tokens: Record<string, string>
  colors: Record<ColorRole, string>
  type: { display: string; text: string; displayWeight: number; displayTracking: string }
  radius: string
  depth: {
    /** The ink of every shadow, and its strength (1 on light grounds). */
    shade: { color: string; strength: number }
    /** The 1px light on top of a raised surface and of a filled button: white at a number, or a colour expression. */
    lift: { surface: number | string; button: number | string }
    /** The light mixed into the top of a raised face: a token, and how much (percent). */
    sheen: { color: string; amount: number }
    /** The ledge under filled buttons (primary mixed toward black, percent) and under quiet buttons (a colour). */
    edge: { primary: number; quiet: string }
    /** Dark grounds: the raised surfaces' colours with depth on (role to colour). 0 when nothing is raised by colour. */
    raise: 0 | Partial<Record<ColorRole, string>>
    /** The tint of the filled button's drop shadow (a token). */
    glow: string
  }
  sounds: { family: (typeof SOUND_FAMILIES)[number]; pitch: number; brightness: number; success: (typeof SUCCESS_VOICES)[number]; level: number }
  depthBar: 'default' | 'flat' | Record<string, unknown>
  approval: { by: string; at: string; words: string; pass?: string; hash?: string }
  /**
   * A text pair the owner approved under 4.5, recorded with its contrast so it cannot get worse unseen.
   * The validator refuses one whose measured contrast moved by more than 0.01.
   */
  contrastExceptions?: Array<{ pair: string; contrast: number; why: string }>
}

export type Problem = { field: string; words: string }

const isObj = (v: unknown): v is Record<string, any> => typeof v === 'object' && v !== null && !Array.isArray(v)
const isStr = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

/** Every role resolved to a colour. Depth on applies `depth.raise`; flat leaves it out. */
export function resolveTheme(r: BrandTheme, o: { flat?: boolean } = {}): Record<ColorRole, RGBA> {
  const out = {} as Record<ColorRole, RGBA>
  for (const role of COLOR_ROLES) out[role] = resolveColor(r.colors[role], r.tokens)
  if (!o.flat && isObj(r.depth?.raise)) {
    for (const [role, expr] of Object.entries(r.depth.raise)) out[role as ColorRole] = resolveColor(expr as string, r.tokens)
  }
  return out
}

/** Check a record. An empty list means it is a valid brand-theme/v1 record. */
export function validateTheme(r: unknown): Problem[] {
  const p: Problem[] = []
  const add = (field: string, words: string) => p.push({ field, words })
  if (!isObj(r)) return [{ field: '(record)', words: 'not a JSON object' }]

  if (r.format !== FORMAT) add('format', `unknown format "${r.format}": this validator reads ${FORMAT}`)
  if (!isStr(r.id) || !/^[a-z][a-z0-9-]*$/.test(r.id)) add('id', 'missing or not kebab-case')
  for (const f of ['name', 'essence', 'radius'] as const) if (!isStr(r[f])) add(f, 'missing')
  if (isStr(r.radius) && !/^\d+(\.\d+)?(px|rem)$/.test(r.radius)) add('radius', `not a length: ${r.radius}`)
  if (r.ground !== 'light' && r.ground !== 'dark') add('ground', 'must be "light" or "dark"')

  const tokens: Record<string, string> = isObj(r.tokens) ? r.tokens : {}
  if (!isObj(r.tokens)) add('tokens', 'missing')
  for (const [k, v] of Object.entries(tokens)) {
    if (!/^[a-z][a-z0-9-]*$/.test(k)) add(`tokens.${k}`, 'a token name is lower-case kebab')
    if (typeof v !== 'string' || !isHex(v)) add(`tokens.${k}`, `not a hex colour: ${v}`)
  }

  const colour = (field: string, v: unknown) => {
    if (!isStr(v)) return add(field, 'missing')
    if (isHex(v)) return add(field, `bare hex ${v}: name it in tokens and use the token`)
    try {
      resolveColor(v, tokens)
    } catch (e) {
      add(field, (e as Error).message)
    }
  }
  const colors = isObj(r.colors) ? r.colors : {}
  if (!isObj(r.colors)) add('colors', 'missing')
  for (const role of COLOR_ROLES) colour(`colors.${role}`, colors[role])
  for (const k of Object.keys(colors)) if (!(COLOR_ROLES as readonly string[]).includes(k)) add(`colors.${k}`, 'not a role of brand-theme/v1')

  const t = r.type
  if (!isObj(t)) add('type', 'missing')
  else {
    if (!isStr(t.display)) add('type.display', 'missing')
    if (!isStr(t.text)) add('type.text', 'missing')
    if (!isNum(t.displayWeight)) add('type.displayWeight', 'missing or not a number')
    if (!isStr(t.displayTracking)) add('type.displayTracking', 'missing')
  }

  const d = r.depth
  if (!isObj(d)) add('depth', 'missing')
  else {
    if (!isObj(d.shade)) add('depth.shade', 'missing')
    else {
      colour('depth.shade.color', d.shade.color)
      if (!isNum(d.shade.strength) || d.shade.strength < 0) add('depth.shade.strength', 'a number, 0 or more')
    }
    if (!isObj(d.lift)) add('depth.lift', 'missing')
    else for (const k of ['surface', 'button'] as const) {
      const v = d.lift[k]
      if (isNum(v)) { if (v < 0 || v > 1) add(`depth.lift.${k}`, 'a number from 0 to 1, or a colour') }
      else colour(`depth.lift.${k}`, v)
    }
    if (!isObj(d.sheen)) add('depth.sheen', 'missing')
    else {
      colour('depth.sheen.color', d.sheen.color)
      if (!isNum(d.sheen.amount) || d.sheen.amount < 0 || d.sheen.amount > 100) add('depth.sheen.amount', 'a percent, 0 to 100')
    }
    if (!isObj(d.edge)) add('depth.edge', 'missing')
    else {
      if (!isNum(d.edge.primary) || d.edge.primary < 0 || d.edge.primary > 100) add('depth.edge.primary', 'a percent toward black, 0 to 100')
      colour('depth.edge.quiet', d.edge.quiet)
    }
    if (d.raise !== 0) {
      if (!isObj(d.raise)) add('depth.raise', '0, or roles to colours')
      else for (const [role, v] of Object.entries(d.raise)) {
        if (!(COLOR_ROLES as readonly string[]).includes(role)) add(`depth.raise.${role}`, 'not a role of brand-theme/v1')
        else colour(`depth.raise.${role}`, v)
      }
    }
    colour('depth.glow', d.glow)
  }

  const s = r.sounds
  if (!isObj(s)) add('sounds', 'missing')
  else {
    if (!(SOUND_FAMILIES as readonly string[]).includes(s.family)) add('sounds.family', `one of ${SOUND_FAMILIES.join(', ')}`)
    if (!isNum(s.pitch) || s.pitch <= 0) add('sounds.pitch', 'a frequency in Hz')
    if (!isNum(s.brightness) || s.brightness <= 0) add('sounds.brightness', 'a number above 0')
    if (!(SUCCESS_VOICES as readonly string[]).includes(s.success)) add('sounds.success', `one of ${SUCCESS_VOICES.join(', ')}`)
    if (!isNum(s.level) || s.level > 0) add('sounds.level', 'a peak in dBFS, 0 or below')
  }

  if (!(r.depthBar === 'default' || r.depthBar === 'flat' || isObj(r.depthBar))) add('depthBar', '"default", "flat", or thresholds')

  const a = r.approval
  if (!isObj(a)) add('approval', 'missing')
  else {
    if (!isStr(a.by)) add('approval.by', 'missing')
    if (!isStr(a.at) || !/^\d{4}-\d{2}-\d{2}/.test(a.at)) add('approval.at', 'missing or not a date')
    if (!isStr(a.words)) add('approval.words', 'missing')
  }

  const ex: Array<Record<string, any>> = r.contrastExceptions === undefined ? [] : r.contrastExceptions
  if (!Array.isArray(ex)) add('contrastExceptions', 'a list')
  else ex.forEach((e, i) => {
    if (!isObj(e) || !isStr(e.pair) || !isNum(e.contrast) || !isStr(e.why)) add(`contrastExceptions.${i}`, 'needs pair, contrast and why')
  })

  // Text roles on their grounds, as drawn flat and with depth on: the lower of the two counts.
  if (p.length === 0) {
    for (const [pair, k] of Object.entries(textContrasts(r as BrandTheme))) {
      if (k >= 4.5) continue
      const [text] = pair.split(' on ')
      const e = (ex as any[]).find((x) => x.pair === pair)
      const shown = k.toFixed(2)
      if (!e) add(`colors.${text}`, `${pair} is ${shown}, under 4.5`)
      else if (Math.abs(e.contrast - k) > 0.01) add(`colors.${text}`, `${pair} is ${shown}, under 4.5, and the exception was recorded at ${e.contrast}`)
    }
    for (const e of ex as any[]) {
      if (isObj(e) && isStr(e.pair) && !(e.pair in textContrasts(r as BrandTheme))) add('contrastExceptions', `"${e.pair}" is not a text pair`)
    }
  }
  return p
}

/** The contrast of each text pair, the lower of flat and depth on, keyed "text on ground". */
export function textContrasts(r: BrandTheme): Record<string, number> {
  const out: Record<string, number> = {}
  for (const flat of [true, false]) {
    const c = resolveTheme(r, { flat })
    for (const [text, ground] of TEXT_PAIRS) {
      const k = contrast(c[text], c[ground])
      const key = `${text} on ${ground}`
      out[key] = Math.min(out[key] ?? Infinity, k)
    }
  }
  return out
}
