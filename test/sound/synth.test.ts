// The sound synthesis (src/sound/synth.ts): the approved nine sounds per brand, made in code from a recipe.
// The reference below is the three primitives of the approved vibe check's tools/make-sounds.mjs, copied
// verbatim (rng, partial, wood, noise and finish), so Maison's tap is checked against the sound Gary approved.
import { makeSound, SOUND_NAMES, MOMENT_SOUNDS, PRESS_SOUNDS, MAISON_SOUNDS, GARDEN_SOUNDS, type SoundRecipe } from '../../src/sound/index.js'

// ---------- reference: make-sounds.mjs, verbatim ----------
const SR = 48000
function rng(seed: number) {
  return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
const ms = (x: number) => Math.round((x / 1000) * SR)
const buffer = (lengthMs: number) => new Float32Array(ms(lengthMs))
function partial(out: Float32Array, { at = 0, f, amp = 1, decay = 30, attack = 1.5, glide = 0, glideMs = 60 }: { at?: number; f: number; amp?: number; decay?: number; attack?: number; glide?: number; glideMs?: number }) {
  const start = ms(at), n = out.length - start
  let phase = 0
  for (let i = 0; i < n; i++) {
    const t = (i / SR) * 1000
    const env = (t < attack ? t / attack : 1) * Math.exp(-Math.max(0, t - attack) / decay)
    if (env < 1e-5 && t > attack) break
    const fNow = f * (1 + glide * Math.min(t / glideMs, 1))
    phase += (2 * Math.PI * fNow) / SR
    out[start + i] += amp * env * Math.sin(phase)
  }
}
function wood(out: Float32Array, { at = 0, f, amp = 1, decay = 22 }: { at?: number; f: number; amp?: number; decay?: number }) {
  partial(out, { at, f, amp, decay })
  partial(out, { at, f: f * 2.57, amp: amp * 0.32, decay: decay * 0.55 })
  partial(out, { at, f: f * 4.21, amp: amp * 0.1, decay: decay * 0.3 })
}
function noise(out: Float32Array, { at = 0, dur = 20, amp = 0.3, lp = 2000, lpEnd = lp, hp = 80, shape = 'hit', seed = 7 }: { at?: number; dur?: number; amp?: number; lp?: number; lpEnd?: number; hp?: number; shape?: string; seed?: number }) {
  const r = rng(seed), start = ms(at), n = Math.min(ms(dur), out.length - start)
  let low = 0, prevIn = 0, prevHp = 0
  for (let i = 0; i < n; i++) {
    const u = i / n
    const cutoff = lp + (lpEnd - lp) * u
    const a = 1 - Math.exp((-2 * Math.PI * cutoff) / SR)
    const white = r() * 2 - 1
    low += a * (white - low)
    const rc = 1 / (2 * Math.PI * hp), dt = 1 / SR, k = rc / (rc + dt)
    const high = k * (prevHp + low - prevIn); prevIn = low; prevHp = high
    const env = shape === 'swell' ? Math.sin(Math.PI * u) ** 1.6 : Math.min(1, (i / SR) * 1000 / 0.8) * Math.exp(-u * 5)
    out[start + i] += amp * env * high
  }
}
function finish(out: Float32Array, peak = 0.25) {
  let max = 0
  for (const v of out) max = Math.max(max, Math.abs(v))
  const g = max > 0 ? peak / max : 0
  const fade = ms(6)
  for (let i = 0; i < out.length; i++) {
    const tail = out.length - i
    out[i] *= g * (tail < fade ? tail / fade : 1)
  }
  return out
}
const referenceMaisonTap = () => { const o = buffer(90); wood(o, { f: 1050 }); noise(o, { dur: 10, amp: 0.25, lp: 2600 }); return finish(o) }
// ----------------------------------------------------------

const peakOf = (s: Float32Array) => s.reduce((m, v) => Math.max(m, Math.abs(v)), 0)
const db = (x: number) => 20 * Math.log10(x)
const durationMs = (s: Float32Array, rate = SR) => (s.length / rate) * 1000
const FAMILIES: [string, SoundRecipe][] = [['Maison', MAISON_SOUNDS], ['Garden', GARDEN_SOUNDS]]

test('the nine names, split into the moment sounds (on by default) and the press sounds (off by default)', () => {
  expect([...SOUND_NAMES]).toEqual(['tap', 'toggle-on', 'toggle-off', 'record-start', 'record-stop', 'send', 'success', 'error', 'sheet-open'])
  expect([...MOMENT_SOUNDS].sort()).toEqual(['error', 'record-start', 'record-stop', 'send', 'success'])
  expect([...PRESS_SOUNDS].sort()).toEqual(['sheet-open', 'tap', 'toggle-off', 'toggle-on'])
  expect(MAISON_SOUNDS).toEqual({ family: 'wood', pitch: 1050, brightness: 1, success: 'marimba', level: -12 })
  expect(GARDEN_SOUNDS).toEqual({ family: 'bubble', pitch: 1500, brightness: 1, success: 'bell', level: -12 })
})

test('Maison tap is the approved make-sounds tap, scaled to the recipe level', () => {
  const ref = referenceMaisonTap()
  const got = makeSound(MAISON_SOUNDS, 'tap')
  expect(got.length).toBe(ref.length)
  const scale = 10 ** (-12 / 20) / 0.25
  let worst = 0
  for (let i = 0; i < ref.length; i++) worst = Math.max(worst, Math.abs(got[i] - ref[i] * scale))
  expect(worst).toBeLessThan(1e-6)
})

describe.each(FAMILIES)('%s', (_name, recipe) => {
  test('every sound except success is under 200 ms; success is under 700 ms', () => {
    for (const name of SOUND_NAMES) {
      const d = durationMs(makeSound(recipe, name))
      if (name === 'success') expect(d).toBeLessThan(700)
      else expect(d, name).toBeLessThan(200)
    }
  })

  test('the tap peaks within 0.5 dB of the recipe level, at -12 and at -20', () => {
    expect(Math.abs(db(peakOf(makeSound(recipe, 'tap'))) - -12)).toBeLessThan(0.5)
    expect(Math.abs(db(peakOf(makeSound({ ...recipe, level: -20 }, 'tap'))) - -20)).toBeLessThan(0.5)
  })

  test('nothing clips and nothing is silent', () => {
    for (const name of SOUND_NAMES) {
      const p = peakOf(makeSound(recipe, name))
      expect(p, name).toBeGreaterThan(0.01)
      expect(p, name).toBeLessThanOrEqual(1)
    }
  })

  test('the same recipe makes the same samples, every time', () => {
    for (const name of SOUND_NAMES) expect(makeSound(recipe, name), name).toEqual(makeSound(recipe, name))
  })
})

test('the two families sound different', () => {
  expect(makeSound(GARDEN_SOUNDS, 'tap').length).not.toBe(makeSound(MAISON_SOUNDS, 'tap').length)
})

test('the sample rate sets the length, so a 44.1 kHz context gets a 44.1 kHz sound of the same duration', () => {
  const s = makeSound(MAISON_SOUNDS, 'tap', 44100)
  expect(Math.round(durationMs(s, 44100))).toBe(90)
})

test('pitch moves the frequencies: an octave up crosses zero about twice as often', () => {
  const crossings = (s: Float32Array) => { let n = 0; for (let i = 1; i < s.length; i++) if ((s[i - 1] < 0) !== (s[i] < 0)) n++; return n }
  // garden success is pure partials, no noise, so zero crossings track the pitch.
  const base = crossings(makeSound(GARDEN_SOUNDS, 'success'))
  const up = crossings(makeSound({ ...GARDEN_SOUNDS, pitch: 3000 }, 'success'))
  expect(up / base).toBeGreaterThan(1.8)
  expect(up / base).toBeLessThan(2.2)
})

test('brightness changes the sound, and 1 is the approved one', () => {
  expect(makeSound({ ...MAISON_SOUNDS, brightness: 0.5 }, 'tap')).not.toEqual(makeSound(MAISON_SOUNDS, 'tap'))
})

test('the success voice is the recipe\'s: a bell success on the wood family is the bell', () => {
  expect(makeSound({ ...MAISON_SOUNDS, success: 'bell' }, 'success').length).toBe(makeSound(GARDEN_SOUNDS, 'success').length)
})
