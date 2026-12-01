// The interface sounds, made in code from a recipe. Pure: same recipe, same samples, in any browser or in Node.
//
// Ported from the approved vibe check (component-vibe/tools/make-sounds.mjs, round 3, 2026-12-01): the same
// primitives (seeded noise, decaying partials, the wooden bar, the marimba, the bubble, the bell) and both
// families, moved from a build script that wrote .m4a files through macOS afconvert into a function the engine
// calls on first use. No audio files, no macOS tool.
//
// A recipe (`brand-theme/v1` `sounds`) moves the approved sound, it never replaces it:
//   - pitch: every frequency is scaled by pitch / the family's tap pitch (wood 1050 Hz, bubble 1500 Hz);
//   - brightness: scales the noise low-pass cutoffs and the upper partials' amplitudes (1 = approved);
//   - success: the success voice, marimba (Maison) or bell (Garden), whatever the family;
//   - level: the tap peaks at 10^(level/20); every other sound keeps its approved peak ratio to the tap.

export const SOUND_NAMES = ['tap', 'toggle-on', 'toggle-off', 'record-start', 'record-stop', 'send', 'success', 'error', 'sheet-open'] as const
export type SoundName = (typeof SOUND_NAMES)[number]

/** The moments a person is told about: on by default (call `sound-default`, 2026-12-01). */
export const MOMENT_SOUNDS = ['success', 'error', 'send', 'record-start', 'record-stop'] as const satisfies readonly SoundName[]
/** The presses: off until the person turns on "All interface sounds". */
export const PRESS_SOUNDS = ['tap', 'toggle-on', 'toggle-off', 'sheet-open'] as const satisfies readonly SoundName[]

/** The two families of sound: soft wooden knocks, or rounder bubbles. */
export type SoundFamily = 'wood' | 'bubble'

export interface SoundRecipe {
  family: SoundFamily
  /** The tap's base note, in Hz. */
  pitch: number
  /** 1 is the approved sound; under 1 is duller, over 1 brighter. */
  brightness: number
  success: 'marimba' | 'bell'
  /** The tap's peak, in dBFS. */
  level: number
}

export const MAISON_SOUNDS: SoundRecipe = { family: 'wood', pitch: 1050, brightness: 1, success: 'marimba', level: -12 }
export const GARDEN_SOUNDS: SoundRecipe = { family: 'bubble', pitch: 1500, brightness: 1, success: 'bell', level: -12 }

/** Mono samples on a plain ArrayBuffer, which AudioBuffer.copyToChannel takes. */
export type Samples = Float32Array<ArrayBuffer>

const FAMILY_TAP_PITCH = { wood: 1050, bubble: 1500 } satisfies Record<SoundFamily, number>
/** make-sounds' finish() peaks were relative to this tap peak. */
const APPROVED_TAP_PEAK = 0.25

interface PartialOpts { at?: number; f: number; amp?: number; decay?: number; attack?: number; glide?: number; glideMs?: number }
interface NoiseOpts { at?: number; dur?: number; amp?: number; lp?: number; lpEnd?: number; hp?: number; shape?: 'hit' | 'swell'; seed?: number }

/** mulberry32, so the noise is the same every run. */
function rng(seed: number) {
  return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

function kit(SR: number, recipe: SoundRecipe) {
  const k = recipe.pitch / FAMILY_TAP_PITCH[recipe.family]
  const b = recipe.brightness
  const gain = 10 ** (recipe.level / 20) / APPROVED_TAP_PEAK
  const ms = (x: number) => Math.round((x / 1000) * SR)
  const buffer = (lengthMs: number) => new Float32Array(ms(lengthMs))

  /** One decaying partial. glide raises the pitch by that fraction over glideMs (a bubble); negative falls. Unscaled. */
  function raw(out: Samples, { at = 0, f, amp = 1, decay = 30, attack = 1.5, glide = 0, glideMs = 60 }: PartialOpts) {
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
  /** A fundamental at the recipe's pitch. */
  const partial = (out: Samples, o: PartialOpts) => raw(out, { ...o, f: o.f * k })
  /** An upper partial: its amplitude follows brightness. */
  const upper = (out: Samples, o: PartialOpts) => raw(out, { ...o, f: o.f * k, amp: (o.amp ?? 1) * b })

  /** A struck small wooden bar: three inharmonic modes that die fast. */
  function wood(out: Samples, { at = 0, f, amp = 1, decay = 22 }: { at?: number; f: number; amp?: number; decay?: number }) {
    partial(out, { at, f, amp, decay })
    upper(out, { at, f: f * 2.57, amp: amp * 0.32, decay: decay * 0.55 })
    upper(out, { at, f: f * 4.21, amp: amp * 0.1, decay: decay * 0.3 })
  }
  /** A marimba bar: the warm note under the success sound. */
  function marimba(out: Samples, { at = 0, f, amp = 1, decay = 260 }: { at?: number; f: number; amp?: number; decay?: number }) {
    partial(out, { at, f, amp, decay, attack: 2 })
    upper(out, { at, f: f * 3.93, amp: amp * 0.22, decay: decay * 0.25, attack: 1 })
    upper(out, { at, f: f * 9.2, amp: amp * 0.05, decay: decay * 0.08, attack: 0.5 })
  }
  /** A round bubble: a sine that glides up, with a little second harmonic. */
  function bubble(out: Samples, { at = 0, f, amp = 1, decay = 34, glide = 0.28, glideMs = 40 }: { at?: number; f: number; amp?: number; decay?: number; glide?: number; glideMs?: number }) {
    partial(out, { at, f, amp, decay, attack: 2.5, glide, glideMs })
    upper(out, { at, f: f * 2, amp: amp * 0.12, decay: decay * 0.6, attack: 2.5, glide, glideMs })
  }
  /** A small bell: near-harmonic partials, longer ring. */
  function bell(out: Samples, { at = 0, f, amp = 1, decay = 230 }: { at?: number; f: number; amp?: number; decay?: number }) {
    partial(out, { at, f, amp, decay, attack: 3 })
    upper(out, { at, f: f * 2.01, amp: amp * 0.18, decay: decay * 0.5, attack: 2 })
    upper(out, { at, f: f * 3.02, amp: amp * 0.05, decay: decay * 0.25, attack: 2 })
  }
  /** Filtered noise: felt, air, a swoosh. lp/lpEnd sweep a one-pole low-pass (scaled by brightness); hp removes rumble. */
  function noise(out: Samples, { at = 0, dur = 20, amp = 0.3, lp = 2000, lpEnd = lp, hp = 80, shape = 'hit', seed = 7 }: NoiseOpts) {
    lp *= b; lpEnd *= b
    const r = rng(seed), start = ms(at), n = Math.min(ms(dur), out.length - start)
    let low = 0, prevIn = 0, prevHp = 0
    for (let i = 0; i < n; i++) {
      const u = i / n
      const cutoff = lp + (lpEnd - lp) * u
      const a = 1 - Math.exp((-2 * Math.PI * cutoff) / SR)
      const white = r() * 2 - 1
      low += a * (white - low)
      const rc = 1 / (2 * Math.PI * hp), dt = 1 / SR, kk = rc / (rc + dt)
      const high = kk * (prevHp + low - prevIn); prevIn = low; prevHp = high
      const env = shape === 'swell' ? Math.sin(Math.PI * u) ** 1.6 : Math.min(1, (i / SR) * 1000 / 0.8) * Math.exp(-u * 5)
      out[start + i] += amp * env * high
    }
  }
  /** Normalise to the approved peak p, moved to the recipe level, with a 6 ms fade so nothing clicks. */
  function finish(out: Samples, p = APPROVED_TAP_PEAK) {
    const peak = p * gain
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

  const success: Record<SoundRecipe['success'], () => Samples> = {
    marimba: () => { const o = buffer(620); marimba(o, { f: 523.25, amp: 0.85 }); marimba(o, { at: 110, f: 783.99 }); return finish(o, 0.24) },
    bell: () => { const o = buffer(680); bell(o, { f: 659.25, amp: 0.8 }); bell(o, { at: 95, f: 987.77, amp: 0.8 }); bell(o, { at: 190, f: 1318.5 }); return finish(o, 0.22) },
  }

  const families: Record<SoundFamily, Record<Exclude<SoundName, 'success'>, () => Samples>> = {
    wood: {
      tap: () => { const o = buffer(90); wood(o, { f: 1050 }); noise(o, { dur: 10, amp: 0.25, lp: 2600 }); return finish(o) },
      'toggle-on': () => { const o = buffer(130); wood(o, { f: 820, amp: 0.8 }); wood(o, { at: 45, f: 1180 }); return finish(o) },
      'toggle-off': () => { const o = buffer(130); wood(o, { f: 1120 }); wood(o, { at: 45, f: 760, amp: 0.75 }); return finish(o, 0.22) },
      'record-start': () => { const o = buffer(180); wood(o, { f: 660, decay: 30 }); wood(o, { at: 60, f: 990, decay: 34 }); noise(o, { dur: 14, amp: 0.2, lp: 900 }); return finish(o) },
      'record-stop': () => { const o = buffer(180); wood(o, { f: 990, decay: 30 }); wood(o, { at: 60, f: 600, decay: 40 }); return finish(o) },
      send: () => { const o = buffer(195); noise(o, { dur: 120, amp: 0.5, lp: 500, lpEnd: 4200, hp: 200, shape: 'swell', seed: 11 }); wood(o, { at: 112, f: 1400, amp: 0.7, decay: 18 }); return finish(o) },
      error: () => { const o = buffer(195); wood(o, { f: 300, decay: 40 }); noise(o, { dur: 16, amp: 0.25, lp: 700 }); wood(o, { at: 95, f: 250, decay: 40 }); noise(o, { at: 95, dur: 16, amp: 0.25, lp: 700, seed: 9 }); return finish(o, 0.24) },
      'sheet-open': () => { const o = buffer(190); noise(o, { dur: 150, amp: 0.6, lp: 260, lpEnd: 1700, hp: 60, shape: 'swell', seed: 5 }); partial(o, { f: 140, amp: 0.35, decay: 40, attack: 4 }); return finish(o, 0.22) },
    },
    bubble: {
      tap: () => { const o = buffer(110); bubble(o, { f: 1500 }); return finish(o) },
      'toggle-on': () => { const o = buffer(140); bubble(o, { f: 1150, amp: 0.8 }); bubble(o, { at: 45, f: 1750 }); return finish(o) },
      'toggle-off': () => { const o = buffer(140); bubble(o, { f: 1700, glide: -0.12 }); bubble(o, { at: 45, f: 1120, glide: -0.12, amp: 0.8 }); return finish(o, 0.22) },
      'record-start': () => { const o = buffer(185); bubble(o, { f: 880, decay: 40 }); bubble(o, { at: 60, f: 1320, decay: 44 }); return finish(o) },
      'record-stop': () => { const o = buffer(185); bubble(o, { f: 1320, decay: 40, glide: -0.1 }); bubble(o, { at: 60, f: 880, decay: 48, glide: -0.1 }); return finish(o) },
      send: () => { const o = buffer(195); partial(o, { f: 700, amp: 0.8, decay: 70, attack: 6, glide: 2.1, glideMs: 120 }); bubble(o, { at: 115, f: 2100, amp: 0.45, decay: 24 }); return finish(o) },
      error: () => { const o = buffer(195); bubble(o, { f: 440, glide: -0.15, decay: 40 }); bubble(o, { at: 90, f: 370, glide: -0.15, decay: 44 }); return finish(o, 0.24) },
      'sheet-open': () => { const o = buffer(190); partial(o, { f: 320, amp: 0.8, decay: 90, attack: 20, glide: 1.1, glideMs: 150 }); noise(o, { dur: 150, amp: 0.12, lp: 6000, hp: 2200, shape: 'swell', seed: 3 }); return finish(o, 0.2) },
    },
  }

  return (name: SoundName) => (name === 'success' ? success[recipe.success]() : families[recipe.family][name]())
}

/** One sound's samples, mono, at the given rate (the audio context's own, so nothing is resampled). */
export function makeSound(recipe: SoundRecipe, name: SoundName, sampleRate = 48000): Samples {
  return kit(sampleRate, recipe)(name)
}
