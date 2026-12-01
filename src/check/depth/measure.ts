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
// - An optional `ground` rect is a patch of bare page; the raise measure reads the page there.
import { toOklab } from '../../theme/color.ts'

export type Img = { width: number; height: number; data: Uint8Array | Uint8ClampedArray }
export type Rect = { x: number; y: number; width: number; height: number }
export type PartMeasures = { ledge?: number; drop?: number; top?: number; raise?: number; well?: number; pressMove?: number; pressLedge?: number }
export type Measures = Record<string, PartMeasures>
export type PartKind = 'button' | 'quiet' | 'surface' | 'field'

/** Which measures a part takes. A name not listed is a filled button. */
export const PART_KINDS: Record<string, PartKind> = {
  primary: 'button', 'hand-drawn': 'button',
  secondary: 'quiet', outline: 'quiet', destructive: 'quiet', mic: 'quiet',
  card: 'surface', menu: 'surface',
  field: 'field',
}
export const kindOf = (part: string, kinds: Record<string, PartKind> = PART_KINDS): PartKind => kinds[part] ?? 'button'

/** Which measures each kind takes (`raise` is judged on dark grounds only). */
export const KIND_MEASURES: Record<PartKind, Array<keyof PartMeasures>> = {
  button: ['ledge', 'drop', 'top', 'pressMove', 'pressLedge'],
  quiet: ['ledge', 'drop', 'top', 'raise', 'pressMove', 'pressLedge'],
  surface: ['drop', 'top', 'raise'],
  field: ['well'],
}

/** In CSS px, below the face's bottom edge. */
export const GEOMETRY = { ledgeRow: [0, 2], ledgeGround: 12, dropBand: [3, 10], dropGround: 24, wellRows: [1, 4] } as const

function median(xs: number[]): number {
  if (!xs.length) return NaN
  const s = [...xs].sort((a, b) => a - b)
  const m = s.length >> 1
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

/** The median OKLab L (0-100) of the pixels in a CSS px box. NaN when the box is off the picture. */
export function bandL(img: Img, x0: number, x1: number, y0: number, y1: number, scale: number): number {
  const ys = Math.max(0, Math.floor(y0 * scale)), ye = Math.min(img.height, Math.ceil(y1 * scale))
  const xs = Math.max(0, Math.floor(x0 * scale)), xe = Math.min(img.width, Math.ceil(x1 * scale))
  const ls: number[] = []
  for (let y = ys; y < ye; y++)
    for (let x = xs; x < xe; x++) {
      const i = (y * img.width + x) * 4
      ls.push(toOklab({ r: img.data[i], g: img.data[i + 1], b: img.data[i + 2] })[0] * 100)
    }
  return median(ls)
}

const r2 = (v: number) => Math.round(v * 100) / 100
const num = (v: number) => (Number.isFinite(v) ? r2(v) : undefined)

function measureOne(img: Img, r: Rect, s: number, kind: PartKind, groundL: number | undefined): PartMeasures {
  const x0 = r.x + r.width / 3, x1 = r.x + (2 * r.width) / 3
  const row = (y0: number, y1: number) => bandL(img, x0, x1, y0, y1, s)
  const B = r.y + r.height
  const mid = r.y + r.height / 2
  const faceMid = row(mid - 0.5, mid + 0.5)
  const m: PartMeasures = {}
  const want = KIND_MEASURES[kind]
  if (want.includes('ledge')) m.ledge = num(row(B + GEOMETRY.ledgeGround, B + GEOMETRY.ledgeGround + 1) - row(B + GEOMETRY.ledgeRow[0], B + GEOMETRY.ledgeRow[1]))
  if (want.includes('drop')) m.drop = num(row(B + GEOMETRY.dropGround, B + GEOMETRY.dropGround + 1) - row(B + GEOMETRY.dropBand[0], B + GEOMETRY.dropBand[1]))
  if (want.includes('top')) m.top = num(row(r.y, r.y + 1) - faceMid)
  if (want.includes('raise')) m.raise = num(faceMid - (groundL ?? row(B + GEOMETRY.dropGround, B + GEOMETRY.dropGround + 1)))
  if (want.includes('well')) m.well = num(faceMid - row(r.y + GEOMETRY.wellRows[0], r.y + GEOMETRY.wellRows[1]))
  return m
}

const LOWER_IS_WORSE: Array<keyof PartMeasures> = ['ledge', 'drop', 'top', 'raise', 'well', 'pressMove']

function worst(a: PartMeasures, b: PartMeasures): PartMeasures {
  const out: PartMeasures = { ...a }
  for (const [k, v] of Object.entries(b) as Array<[keyof PartMeasures, number | undefined]>) {
    if (v === undefined) continue
    const have = out[k]
    if (have === undefined) out[k] = v
    else out[k] = k === 'pressLedge' ? Math.max(have, v) : LOWER_IS_WORSE.includes(k) ? Math.min(have, v) : have
  }
  return out
}

/** Measure every part in `rects` (CSS px) on `img` (device px at `scale`). */
export function measureParts(img: Img, rects: Record<string, Rect | Rect[]>, scale: number, o: { kinds?: Record<string, PartKind> } = {}): Measures {
  const list = (v: Rect | Rect[] | undefined) => (v === undefined ? [] : Array.isArray(v) ? v : [v])
  const groundRect = list(rects.ground)[0]
  const groundL = groundRect ? num(bandL(img, groundRect.x, groundRect.x + groundRect.width, groundRect.y, groundRect.y + groundRect.height, scale)) : undefined
  const out: Measures = {}
  for (const [name, value] of Object.entries(rects)) {
    if (name === 'ground' || name.endsWith('@pressed')) continue
    const kind = kindOf(name, o.kinds)
    const rest = list(value)
    const pressed = list(rects[`${name}@pressed`])
    let m: PartMeasures | undefined
    rest.forEach((r, i) => {
      const one = measureOne(img, r, scale, kind, groundL)
      const p = pressed[i]
      if (p && KIND_MEASURES[kind].includes('pressMove')) {
        one.pressMove = r2(p.y - r.y)
        one.pressLedge = measureOne(img, p, scale, 'button', groundL).ledge
      }
      m = m ? worst(m, one) : one
    })
    if (m) out[name] = m
  }
  return out
}
