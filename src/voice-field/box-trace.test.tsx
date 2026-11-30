import { expect, it } from 'vitest'
import { barsFromSamples } from './rules.js'
import { cometLayers, lapMs, roundedRectPerimeter } from './box-trace.js'

it('measures a rounded box edge: straight sides plus one full circle of corner', () => {
  expect(roundedRectPerimeter(100, 40, 0)).toBe(280)
  expect(roundedRectPerimeter(100, 40, 10)).toBeCloseTo(2 * 80 + 2 * 20 + 2 * Math.PI * 10)
  expect(roundedRectPerimeter(100, 40, 99)).toBeCloseTo(2 * 60 + Math.PI * 40)
})

it('the comet ends every layer at one head, and no dash is longer than half the edge', () => {
  for (const p of [120, 780, 2600]) {
    const layers = cometLayers(p)
    expect(layers.every((l) => l.len > 0 && l.len <= p / 2)).toBe(true)
    expect(layers[layers.length - 1].opacity).toBe(1)
  }
})

it('a lap is the same speed on any box, held between 1.4 s and 2.6 s', () => {
  expect(lapMs(100)).toBe(1400)
  expect(lapMs(1040)).toBe(2000)
  expect(lapMs(9000)).toBe(2600)
})

it('a kept recording draws the same bars every time, scaled to its loudest moment', () => {
  const s = Array.from({ length: 260 }, (_, i) => Math.sin(i / 9))
  expect(barsFromSamples(s, 26)).toEqual(barsFromSamples(s, 26))
  expect(Math.max(...barsFromSamples(s, 26))).toBe(1)
  expect(barsFromSamples([], 5)).toEqual([0.12, 0.12, 0.12, 0.12, 0.12])
})
