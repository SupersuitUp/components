// The mic's rules that are not the DOM, as pure functions so each can be tested on its own.
import { defaultWords, type VoiceFieldWords } from './words.js'

/** A release before the take has run this long was a tap: the take keeps going until the next tap. */
export const TAP_MS = 350
/** A take shorter than this is thrown away ("Too short to keep"). */
export const MIN_MS = 600
/** A take stops itself at ten minutes. */
export const MAX_SEC = 600
/** Below this RMS level the input counts as silence (a quiet room with noise suppression sits near 0.001; speech is 0.02 and up). */
export const SILENCE = 0.01
export const NO_SPEECH_MS = 3000

export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

/**
 * TAP OR HOLD, judged by how long the take has RUN, never by the time since the press.
 * A phone takes a moment to open its microphone and may cancel the touch while it does, so timing
 * from the press read an ordinary tap on an iPhone as a short hold and threw the take away (seen
 * 2026-10-15: a tap did not start the recording, only a hold of about a second did). So: a release
 * while the microphone is still opening, or before the take is TAP_MS old, was a tap, and the take
 * keeps going until the next tap. `startedAt` is null while the microphone is still opening.
 */
export const releaseIsTap = (startedAt: number | null | undefined, now: number) => startedAt == null || now - startedAt < TAP_MS

/** Fires once per take, when the level has stayed under SILENCE for NO_SPEECH_MS. */
export function silenceWatch(startedAt: number, ms = NO_SPEECH_MS, threshold = SILENCE) {
  let lastLoud = startedAt
  let fired = false
  return (level: number, now: number): boolean => {
    if (level >= threshold) { lastLoud = now; return false }
    if (fired || now - lastLoud < ms) return false
    fired = true
    return true
  }
}

/** What to tell a person whose microphone did not open, from the browser's error name. */
export function micError(e: unknown, words: VoiceFieldWords = defaultWords): string {
  const name = String((e as Error)?.name || e)
  if (/NotAllowed|denied|Security/i.test(name)) return words.micBlocked()
  if (/NotFound|Overconstrained/i.test(name)) return words.micMissing()
  if (/NotReadable|Abort/i.test(name)) return words.micBusy()
  return words.micFailed()
}

/** Bars for a kept recording's waveform: `n` heights between 0.12 and 1, read from the audio when the
 *  browser can decode it, else from the bytes, so the same recording always draws the same shape. */
export function barsFromSamples(samples: ArrayLike<number>, n = 26): number[] {
  if (!samples.length) return Array.from({ length: n }, () => 0.12)
  const per = Math.max(1, Math.floor(samples.length / n))
  const raw = Array.from({ length: n }, (_, i) => {
    let peak = 0
    for (let j = i * per; j < Math.min(samples.length, (i + 1) * per); j++) peak = Math.max(peak, Math.abs(samples[j]))
    return peak
  })
  const top = Math.max(...raw) || 1
  return raw.map((v) => Math.max(0.12, Math.min(1, v / top)))
}

/** The kept take's waveform as `n` bars, from a finer reading (`barsFromSamples` at `PEAK_READINGS`): each bar is the
 *  tallest reading in its stretch of the take, so a narrow row keeps every peak and a wide one follows the shape.
 *  The row decides `n` (as many 3 px bars, 3 px apart, as fit); the bars are never stretched. */
export function resampleBars(bars: ArrayLike<number>, n: number): number[] {
  const len = bars.length
  if (!len || n < 1) return Array.from({ length: Math.max(0, n) }, () => 0.12)
  return Array.from({ length: n }, (_, i) => {
    const from = Math.min(len - 1, Math.floor((i * len) / n))
    const to = Math.max(from + 1, Math.floor(((i + 1) * len) / n))
    let peak = 0
    for (let j = from; j < Math.min(len, to); j++) peak = Math.max(peak, bars[j])
    return peak
  })
}

/** How finely a kept take is read before its bars are fitted to the row: enough for a 1440 px row (about 220 bars). */
export const PEAK_READINGS = 256
