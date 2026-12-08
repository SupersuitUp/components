// The kept take's waveform is read once at a fine grain and resampled to however many bars fit its row.
import { expect, test } from 'vitest'
import * as rules from './rules.js'

const resampleBars = (rules as Record<string, unknown>).resampleBars as ((bars: number[], n: number) => number[]) | undefined
const peaks = Array.from({ length: 256 }, (_, i) => (i === 200 ? 1 : 0.12 + 0.5 * Math.abs(Math.sin(i / 9))))

test('resampleBars gives exactly the bars that fit the row', () => {
  expect(typeof resampleBars).toBe('function')
  for (const n of [12, 20, 32, 216, 400]) expect(resampleBars!(peaks, n)).toHaveLength(n)
})

test('resampleBars keeps a narrow peak when it squeezes many readings into few bars', () => {
  expect(Math.max(...resampleBars!(peaks, 12))).toBe(1)
  expect(Math.max(...resampleBars!(peaks, 20))).toBe(1)
})

test('resampleBars follows the shape: the peak lands at the same place along the row', () => {
  for (const n of [20, 64, 216]) {
    const out = resampleBars!(peaks, n)
    expect(Math.abs(out.indexOf(1) / n - 200 / 256)).toBeLessThan(1.5 / n + 1 / 256)
  }
})

test('resampleBars stretches a short reading over more bars without inventing new peaks', () => {
  const few = [0.2, 1, 0.4]
  const out = resampleBars!(few, 9)
  expect(out).toHaveLength(9)
  expect(Math.max(...out)).toBe(1)
  expect(Math.min(...out)).toBeGreaterThanOrEqual(0.2)
})
