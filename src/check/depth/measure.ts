// The depth measures, read from a screenshot's pixels, because the eye sees pixels, not CSS.
// Imports nothing but the colour arithmetic, so an app can vendor src/check/depth with src/theme/color.ts.
//
// Conventions:
// - `img` is RGBA, device pixels (a 3x screenshot of a 390 px page is 1170 px wide).
// - A Rect is in CSS px, as getBoundingClientRect gives it (so it includes a transform), and `scale` is the
//   device scale. A part is keyed by its name (`primary`, `card`, ...); its pressed twin is keyed
//   `<name>@pressed`. On a parts page that is `[data-part="<name>"]` and `[data-part="<name>"][data-pressed]`.
// - The pressed twin must share its resting part's layout top (side by side, aligned to the top), so the
//   difference of the two rects' tops is the press move.
// - A part drawn several times takes Rect[]; each measure keeps its worst value.
// - An optional `ground` rect is a patch of bare page. When it is given, drop and raise read the page there;
//   without it they read the ground 24 px below the part.
//
// What the first calibration (2026-11-30) taught, each a fix to the measure, never to a threshold:
// - The face is read in its side padding (6-14% and 86-94% of the width, middle row), never the middle
//   third, where the label or icon sits: "Delete" in Chromium's font covered the middle third's middle row
//   and read as a dark face.
// - The ledge is the second pixel row under the face (1 to 2 px), so the 1px hairline ring every flat or
//   pressed part has is not read as a ledge; and it counts either way (absolute), because on a dark ground
//   a bronze button's ledge is lighter than the page and still plainly visible.
// - A face already at the light limit (L 99.5 or more, white on white) cannot show a top light: `top` is
//   skipped for it, and the skip is named.
// - Drop reads the bare page, not the ground 24 px away, when the page gives a ground patch: a menu's
//   level 3 shadow still darkens the page 24 px below it, which made the menu read shallower than a card.
import { toOklab } from '../../theme/color.ts'

export type Img = { width: number; height: number; data: Uint8Array | Uint8ClampedArray }
export type Rect = { x: number; y: number; width: number; height: number }
export type MeasureName = 'ledge' | 'drop' | 'top' | 'raise' | 'well' | 'pressMove' | 'pressLedge'
export type PartMeasures = Partial<Record<MeasureName, number>> & { skipped?: Partial<Record<MeasureName, string>> }
export type Measures = Record<string, PartMeasures>
export type PartKind = 'button' | 'quiet' | 'surface' | 'field'

/**
 * Which measures a part takes. A name not listed is a filled button. A filled or tinted face (primary,
 * a hand-drawn bg-primary button, destructive's red tint) is lit by its own colour, so `raise` is not
 * asked of it; quiet buttons and surfaces are neutral faces raised off the page.
 */
export const PART_KINDS: Record<string, PartKind> = {
  primary: 'button', 'hand-drawn': 'button', destructive: 'button',
  secondary: 'quiet', outline: 'quiet', mic: 'quiet',
  card: 'surface', menu: 'surface',
  field: 'field',
}
export const kindOf = (part: string, kinds: Record<string, PartKind> = PART_KINDS): PartKind => kinds[part] ?? 'button'

/** Which measures each kind takes (`raise` is judged on dark grounds only). */
export const KIND_MEASURES: Record<PartKind, MeasureName[]> = {
  button: ['ledge', 'drop', 'top', 'pressMove', 'pressLedge'],
  quiet: ['ledge', 'drop', 'top', 'raise', 'pressMove', 'pressLedge'],
  surface: ['drop', 'top', 'raise'],
  field: ['well'],
}

/** In CSS px. Rows below the face's bottom edge, or inside the field's top edge. */
export const GEOMETRY = { ledgeRow: [1, 2], ledgeGround: 12, dropBand: [3, 10], dropGround: 24, wellRows: [1, 4], faceSides: [[0.06, 0.14], [0.86, 0.94]], lightLimit: 99.5 } as const

function median(xs: number[]): number {
  if (!xs.length) return NaN
  const s = [...xs].sort((a, b) => a - b)
  const m = s.length >> 1
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

function lightness(img: Img, x0: number, x1: number, y0: number, y1: number, scale: number, into: number[]): void {
  const ys = Math.max(0, Math.floor(y0 * scale)), ye = Math.min(img.height, Math.ceil(y1 * scale))
  const xs = Math.max(0, Math.floor(x0 * scale)), xe = Math.min(img.width, Math.ceil(x1 * scale))
  for (let y = ys; y < ye; y++)
    for (let x = xs; x < xe; x++) {
      const i = (y * img.width + x) * 4
      into.push(toOklab({ r: img.data[i], g: img.data[i + 1], b: img.data[i + 2] })[0] * 100)
    }
}

/** The median OKLab L (0-100) of the pixels in a CSS px box. NaN when the box is off the picture. */
export function bandL(img: Img, x0: number, x1: number, y0: number, y1: number, scale: number): number {
  const ls: number[] = []
  lightness(img, x0, x1, y0, y1, scale, ls)
  return median(ls)
}

const r2 = (v: number) => Math.round(v * 100) / 100
const num = (v: number) => (Number.isFinite(v) ? r2(v) : undefined)

function measureOne(img: Img, r: Rect, s: number, kind: PartKind, pageL: number | undefined): PartMeasures {
  const x0 = r.x + r.width / 3, x1 = r.x + (2 * r.width) / 3
  const row = (y0: number, y1: number) => bandL(img, x0, x1, y0, y1, s)
  const B = r.y + r.height
  const mid = r.y + r.height / 2
  const side: number[] = []
  for (const [a, b] of GEOMETRY.faceSides) lightness(img, r.x + a * r.width, r.x + b * r.width, mid - 0.5, mid + 0.5, s, side)
  const face = median(side)
  const ground = pageL ?? row(B + GEOMETRY.dropGround, B + GEOMETRY.dropGround + 1)
  const m: PartMeasures = {}
  const want = KIND_MEASURES[kind]
  if (want.includes('ledge')) m.ledge = num(Math.abs(row(B + GEOMETRY.ledgeGround, B + GEOMETRY.ledgeGround + 1) - row(B + GEOMETRY.ledgeRow[0], B + GEOMETRY.ledgeRow[1])))
  if (want.includes('drop')) m.drop = num(ground - row(B + GEOMETRY.dropBand[0], B + GEOMETRY.dropBand[1]))
  if (want.includes('top')) {
    if (face >= GEOMETRY.lightLimit) m.skipped = { ...m.skipped, top: `the face is at L ${r2(face)}, white: no room for a top light` }
    else m.top = num(row(r.y, r.y + 1) - face)
  }
  if (want.includes('raise')) m.raise = num(face - ground)
  if (want.includes('well')) m.well = num(face - row(r.y + GEOMETRY.wellRows[0], r.y + GEOMETRY.wellRows[1]))
  return m
}

const HIGHER_IS_WORSE: MeasureName[] = ['pressLedge']

function worst(a: PartMeasures, b: PartMeasures): PartMeasures {
  const out: PartMeasures = { ...a }
  for (const [k, v] of Object.entries(b) as Array<[MeasureName | 'skipped', unknown]>) {
    if (k === 'skipped') { out.skipped = { ...out.skipped, ...(v as PartMeasures['skipped']) }; continue }
    if (typeof v !== 'number') continue
    const have = out[k]
    out[k] = have === undefined ? v : HIGHER_IS_WORSE.includes(k) ? Math.max(have, v) : Math.min(have, v)
  }
  return out
}

/** Measure every part in `rects` (CSS px) on `img` (device px at `scale`). */
export function measureParts(img: Img, rects: Record<string, Rect | Rect[]>, scale: number, o: { kinds?: Record<string, PartKind> } = {}): Measures {
  const list = (v: Rect | Rect[] | undefined) => (v === undefined ? [] : Array.isArray(v) ? v : [v])
  const g = list(rects.ground)[0]
  const pageL = g ? num(bandL(img, g.x, g.x + g.width, g.y, g.y + g.height, scale)) : undefined
  const out: Measures = {}
  for (const [name, value] of Object.entries(rects)) {
    if (name === 'ground' || name.endsWith('@pressed')) continue
    const kind = kindOf(name, o.kinds)
    const rest = list(value)
    const pressed = list(rects[`${name}@pressed`])
    let m: PartMeasures | undefined
    rest.forEach((r, i) => {
      const one = measureOne(img, r, scale, kind, pageL)
      const p = pressed[i]
      if (p && KIND_MEASURES[kind].includes('pressMove')) {
        one.pressMove = r2(p.y - r.y)
        one.pressLedge = measureOne(img, p, scale, 'button', pageL).ledge
      }
      m = m ? worst(m, one) : one
    })
    if (m) out[name] = m
  }
  return out
}
