// The bar rule: each threshold is the midpoint between the round 1 (flat) and round 3 (approved) values,
// moved toward round 1 by no more than a third of the gap. `hi` is the smallest round 3 value and `lo` the
// largest round 1 value of a measure, over every theme, part and engine measured. If hi <= lo the measure
// does not separate the rounds, and the measure is what gets fixed, never the threshold.
import type { Bar } from './check.ts'
import type { MeasureName, Measures } from './measure.ts'

export type Sample = { theme: string; ground: 'light' | 'dark'; engine: string; round1: Measures; round3: Measures }
export type MeasureSpan = { lo: number; hi: number; threshold: number; separates: boolean; loAt: string; hiAt: string }
export const BAR_MEASURES = ['ledge', 'drop', 'top', 'well', 'pressMove', 'raise'] as const
export const PRESS_LEDGE_OF_LEDGE = 0.5

/** The threshold for one measure: the midpoint, rounded down to 0.1, so it moves toward round 1 by under 0.1. */
export function threshold(lo: number, hi: number): number {
  const mid = (lo + hi) / 2
  const t = Math.floor(mid * 10) / 10
  return t > lo && mid - t <= (hi - lo) / 3 ? t : Math.round(mid * 100) / 100
}

export function spans(samples: Sample[]): Record<string, MeasureSpan> {
  const out: Record<string, MeasureSpan> = {}
  for (const k of BAR_MEASURES) {
    let lo = -Infinity, hi = Infinity, loAt = '', hiAt = ''
    for (const s of samples) {
      if (k === 'raise' && s.ground !== 'dark') continue
      for (const [part, m3] of Object.entries(s.round3)) {
        const v1 = s.round1[part]?.[k as MeasureName]
        const v3 = m3[k as MeasureName]
        if (v1 !== undefined && v1 > lo) { lo = v1; loAt = `${s.theme} ${part} ${s.engine}` }
        if (v3 !== undefined && v3 < hi) { hi = v3; hiAt = `${s.theme} ${part} ${s.engine}` }
      }
    }
    if (!Number.isFinite(lo) || !Number.isFinite(hi)) continue
    out[k] = { lo, hi, threshold: hi > lo ? threshold(lo, hi) : NaN, separates: hi > lo, loAt, hiAt }
  }
  return out
}

/** The light and dark bars from the measured spans. `raise` is judged on dark grounds only. */
export function barsFrom(sp: Record<string, MeasureSpan>): { light: Bar; dark: Bar } {
  const t = (k: string) => sp[k]?.threshold
  const light: Bar = { ledge: t('ledge'), drop: t('drop'), top: t('top'), well: t('well'), pressMove: t('pressMove'), pressLedgeOfLedge: PRESS_LEDGE_OF_LEDGE }
  return { light, dark: { ...light, raise: t('raise') } }
}
