// checkDepth: hold one theme's measures to its bar. Imports nothing outside src/check/depth.
import { KIND_MEASURES, kindOf, type Measures, type PartKind, type PartMeasures } from './measure.ts'

/** Thresholds in OKLab L (0-100), `pressMove` in CSS px. */
export type Bar = { ledge: number; drop: number; top: number; well: number; pressMove: number; pressLedgeOfLedge: number; raise?: number }
/** default-bar.json: one bar per ground, plus the crop check's `diff`. */
export type BarFile = { light: Bar; dark: Bar; diff?: number; [k: string]: unknown }
export type Failure = { theme: string; part: string; measure: string; value: number; threshold: number }

/** The parts the parts page draws, which a check expects unless told otherwise. */
export const DEFAULT_PARTS = ['primary', 'secondary', 'outline', 'destructive', 'mic', 'card', 'field', 'menu'] as const

export function barFor(bar: BarFile | Bar, ground: 'light' | 'dark'): Bar {
  return 'light' in bar && 'dark' in bar ? (bar as BarFile)[ground] : (bar as Bar)
}

/**
 * Every way `m` falls short of `bar`. A failure names the theme, the part, the measure, the value and the
 * threshold. A part missing from `m` is a failure (`present`), never a skip. `bar: 'flat'` is a brand that
 * is flat on purpose, with its owner's yes: nothing fails.
 */
export function checkDepth(
  theme: { id: string; ground: 'light' | 'dark' },
  m: Measures,
  bar: BarFile | Bar | 'flat',
  o: { parts?: readonly string[]; kinds?: Record<string, PartKind> } = {},
): Failure[] {
  if (bar === 'flat') return []
  const b = barFor(bar, theme.ground)
  const out: Failure[] = []
  const fail = (part: string, measure: string, value: number, threshold: number) =>
    out.push({ theme: theme.id, part, measure, value, threshold })
  const parts = o.parts ?? Object.keys(m)
  for (const part of parts) {
    const pm = m[part]
    if (!pm) {
      fail(part, 'present', 0, 1)
      continue
    }
    for (const k of KIND_MEASURES[kindOf(part, o.kinds)]) {
      if (k === 'raise' && (theme.ground !== 'dark' || b.raise === undefined)) continue
      const v = pm[k as keyof PartMeasures]
      if (k === 'pressLedge') {
        const t = Math.round(b.ledge * b.pressLedgeOfLedge * 100) / 100
        if (v === undefined || !(v < t)) fail(part, k, v ?? NaN, t)
        continue
      }
      const t = (b as Record<string, number | undefined>)[k]
      if (t === undefined) continue
      if (v === undefined || !(v >= t)) fail(part, k, v ?? NaN, t)
    }
  }
  const card = m.card?.drop, menu = m.menu?.drop
  if (parts.includes('menu') && card !== undefined && menu !== undefined && !(menu > card)) {
    fail('menu', 'dropOverCard', Math.round((menu - card) * 100) / 100, 0)
  }
  return out
}
