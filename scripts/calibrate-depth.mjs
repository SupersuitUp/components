#!/usr/bin/env node
// Measure without judging: compile each theme flat (round 1) and full (round 3), shoot its parts page in
// Chromium and WebKit (390 x 844, scale 3, touch), measure, and print round 1 and round 3 per theme, part
// and measure, with the bar the rule gives. --write writes specs/brand-theme/v1/default-bar.json (Gary's yes
// is needed before a changed default bar lands). --json prints everything as JSON.
//   node scripts/calibrate-depth.mjs [--json] [--write]
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium, webkit } from '@playwright/test'
import { compileTheme } from '../src/theme/compile.ts'
import { DEPTH_DEVICE, shootParts } from '../src/check/depth/shoot.ts'
import { measureParts } from '../src/check/depth/measure.ts'
import { decodePng } from '../src/check/depth/png.ts'
import { barsFrom, spans, threshold, PRESS_LEDGE_OF_LEDGE } from '../src/check/depth/bar.ts'
import { depthCompare } from '../src/check/depth/crop.ts'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
export const THEMES = ['themes/maison-dawn.theme.json', 'themes/maison-night.theme.json', 'fixtures/garden/garden.theme.json']
const args = new Set(process.argv.slice(2))

const samples = []
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch()
  const context = await browser.newContext({ ...DEPTH_DEVICE })
  const page = await context.newPage()
  for (const path of THEMES) {
    const r = JSON.parse(readFileSync(join(root, path), 'utf8'))
    const s = { theme: r.id, ground: r.ground, engine: engine.name() }
    for (const [key, flat] of [['round1', true], ['round3', false]]) {
      const shot = await shootParts(page, compileTheme(r, { flat }).css, { theme: r.id, ground: r.ground })
      s[key] = measureParts(decodePng(shot.png), shot.rects, shot.scale)
    }
    // The crop check: flat beside flat is its round 1 value, flat beside compiled its round 3 value.
    const scratch = join(root, '.tmp', 'calibrate-crops', engine.name())
    s.diff = [(await depthCompare(page, r, scratch, { right: 'flat' })).diff, (await depthCompare(page, r, scratch)).diff]
    samples.push(s)
  }
  await browser.close()
}

const sp = spans(samples)
const bars = barsFrom(sp)
const pressLedge3 = Math.max(...samples.flatMap((s) => Object.values(s.round3).map((m) => m.pressLedge ?? -Infinity)))
const rounds = {}
for (const s of samples) for (const part of Object.keys(s.round3)) for (const [k, v3] of Object.entries(s.round3[part])) { if (k === "skipped") continue
  const v1 = s.round1[part]?.[k]
  ;(((rounds[s.theme] ??= {})[part] ??= {})[k] ??= {})[s.engine] = [v1 ?? null, v3]
}

const dLo = Math.max(...samples.map((s) => s.diff[0])), dHi = Math.min(...samples.map((s) => s.diff[1]))
const at = (i, v) => samples.filter((s) => s.diff[i] === v).map((s) => `${s.theme} ${s.engine}`)[0]
const diffSpan = { lo: dLo, hi: dHi, threshold: dHi > dLo ? threshold(dLo, dHi) : NaN, separates: dHi > dLo, loAt: at(0, dLo), hiAt: at(1, dHi), samples: Object.fromEntries(samples.map((s) => [`${s.theme} ${s.engine}`, s.diff])) }

const today = new Date().toLocaleDateString('sv') // local date, YYYY-MM-DD
const file = {
  measured: today,
  rule: 'Each threshold is the midpoint between the round 1 (flat) and round 3 (approved, 2026-12-01) values, rounded down to 0.1 (toward round 1, by under a third of the gap). diff is the crop check: flat beside flat is its round 1 value, flat beside compiled its round 3 value. lo is the largest round 1 value and hi the smallest round 3 value of a measure over Maison Dawn, Maison Night and Garden, every part, Chromium and WebKit, at 390 x 844, scale 3, touch. raise is measured on dark grounds only. pressLedge must stay under pressLedgeOfLedge of the ledge threshold.',
  device: { viewport: DEPTH_DEVICE.viewport, deviceScaleFactor: DEPTH_DEVICE.deviceScaleFactor, isMobile: true, hasTouch: true, engines: ['chromium', 'webkit'] },
  light: bars.light,
  dark: bars.dark,
  spans: sp,
  pressLedgeRound3Max: pressLedge3,
  diff: diffSpan.threshold,
  diffSpan,
  rounds,
}
const out = join(root, 'specs/brand-theme/v1/default-bar.json')
if (args.has('--write')) {
  writeFileSync(out, JSON.stringify(file, null, 2) + '\n')
}

if (args.has('--json')) process.stdout.write(JSON.stringify(file, null, 2) + '\n')
else {
  for (const [theme, parts] of Object.entries(rounds)) {
    console.log(`\n${theme}`)
    for (const [part, ms] of Object.entries(parts)) {
      console.log(`  ${part.padEnd(12)} ${Object.entries(ms).map(([k, e]) => `${k} ${Object.entries(e).map(([en, [a, b]]) => `${en[0]}:${a}->${b}`).join(' ')}`).join(' | ')}`)
    }
  }
  console.log('\nmeasure     lo (round 1 max)          hi (round 3 min)          threshold')
  for (const [k, s] of Object.entries(sp)) {
    console.log(`${k.padEnd(11)} ${String(s.lo).padEnd(7)} ${s.loAt.padEnd(18)} ${String(s.hi).padEnd(7)} ${s.hiAt.padEnd(18)} ${s.separates ? s.threshold : 'DOES NOT SEPARATE'}`)
  }
  console.log(`diff (crop) lo ${dLo} (${diffSpan.loAt}) hi ${dHi} (${diffSpan.hiAt}) threshold ${diffSpan.threshold}`)
  console.log(`pressLedge round 3 max ${pressLedge3}, must be under ${PRESS_LEDGE_OF_LEDGE} x ${bars.light.ledge} = ${PRESS_LEDGE_OF_LEDGE * bars.light.ledge}`)
  if (args.has('--write')) console.log(`\nwrote ${out}`)
}
const bad = Object.entries(sp).filter(([, s]) => !s.separates).map(([k]) => k)
if (bad.length || !diffSpan.separates || !(pressLedge3 < PRESS_LEDGE_OF_LEDGE * bars.light.ledge)) process.exitCode = 1
