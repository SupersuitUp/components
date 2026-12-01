// Colour arithmetic for brand-theme/v1: the colour grammar, sRGB <-> OKLab, WCAG contrast.
// A colour value is a token name, `a / N%` (a token at N% opacity) or `mix(a, b N%)`
// (an OKLab mix of two tokens, b at N%, the same as CSS `color-mix(in oklab, a, b N%)`).

export type RGBA = { r: number; g: number; b: number; a: number }
export type RGB = { r: number; g: number; b: number }

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i
const TOKEN = /^[a-z][a-z0-9-]*$/
const ALPHA = /^([a-z][a-z0-9-]*)\s*\/\s*(\d+(?:\.\d+)?)%$/
const MIX = /^mix\(\s*([a-z][a-z0-9-]*)\s*,\s*([a-z][a-z0-9-]*)\s+(\d+(?:\.\d+)?)%\s*\)$/

export function isHex(s: string): boolean {
  return HEX.test(s.trim())
}

export function parseHex(hex: string): RGBA {
  const m = HEX.exec(hex.trim())
  if (!m) throw new Error(`not a hex colour: ${hex}`)
  let h = m[1]
  if (h.length === 3) h = h.split('').map((c) => c + c).join('')
  const n = (i: number) => parseInt(h.slice(i, i + 2), 16)
  return { r: n(0), g: n(2), b: n(4), a: h.length === 8 ? Math.round((n(6) / 255) * 1000) / 1000 : 1 }
}

export function toHex(c: RGB): string {
  const p = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0').toUpperCase()
  return `#${p(c.r)}${p(c.g)}${p(c.b)}`
}

/** CSS text for a resolved colour: hex when opaque, `rgb(r g b / a)` otherwise. */
export function toCss(c: RGBA): string {
  return c.a >= 1 ? toHex(c) : `rgb(${c.r} ${c.g} ${c.b} / ${round(c.a, 3)})`
}

const round = (v: number, d: number) => Math.round(v * 10 ** d) / 10 ** d

function lin(v: number): number {
  const c = v / 255
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}
function delin(v: number): number {
  const c = v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055
  return Math.max(0, Math.min(255, Math.round(c * 255)))
}

/** OKLab (Ottosson 2020) from sRGB 0-255. L is 0-1 here. */
export function toOklab(c: RGB): [number, number, number] {
  const r = lin(c.r), g = lin(c.g), b = lin(c.b)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ]
}

export function fromOklab([L, A, B]: [number, number, number]): RGB {
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3
  return {
    r: delin(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    g: delin(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    b: delin(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  }
}

/** OKLab lightness on a 0 to 100 scale. */
export function oklabL(c: RGB): number {
  return toOklab(c)[0] * 100
}

/** `color-mix(in oklab, a, b p%)`: premultiplied alpha, as CSS Color 5 says. */
export function mixOklab(a: RGBA, b: RGBA, p: number): RGBA {
  const t = p / 100
  const alpha = a.a * (1 - t) + b.a * t
  const la = toOklab(a), lb = toOklab(b)
  const out = [0, 1, 2].map((i) => (alpha === 0 ? 0 : (la[i] * a.a * (1 - t) + lb[i] * b.a * t) / alpha)) as [number, number, number]
  return { ...fromOklab(out), a: round(alpha, 3) }
}

/** Resolve one colour expression against a theme's tokens. Throws with words a person can act on. */
export function resolveColor(expr: string, tokens: Record<string, string>): RGBA {
  const e = String(expr).trim()
  const tok = (name: string): RGBA => {
    const v = tokens[name]
    if (v === undefined) throw new Error(`unknown token "${name}"`)
    if (!isHex(v)) throw new Error(`token "${name}" is not a hex colour`)
    return parseHex(v)
  }
  if (isHex(e)) throw new Error(`bare hex ${e}: name it in tokens and use the token`)
  let m = MIX.exec(e)
  if (m) {
    const p = Number(m[3])
    if (p > 100) throw new Error(`mix over 100%: ${e}`)
    return mixOklab(tok(m[1]), tok(m[2]), p)
  }
  m = ALPHA.exec(e)
  if (m) {
    const p = Number(m[2])
    if (p > 100) throw new Error(`opacity over 100%: ${e}`)
    return { ...tok(m[1]), a: round(p / 100, 3) }
  }
  if (TOKEN.test(e)) return tok(e)
  throw new Error(`not a colour expression: "${e}" (a token, "a / N%" or "mix(a, b N%)")`)
}

function luminance(c: RGB): number {
  return 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b)
}

/** WCAG 2 contrast ratio. Accepts hex strings or resolved colours. */
export function contrast(a: RGB | string, b: RGB | string): number {
  const ca = typeof a === 'string' ? parseHex(a) : a
  const cb = typeof b === 'string' ? parseHex(b) : b
  const la = luminance(ca), lb = luminance(cb)
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

/** `r g b` channel text, for `--shade-rgb` and `--primary-glow-rgb`. */
export function rgbChannels(c: RGB): string {
  return `${c.r} ${c.g} ${c.b}`
}
