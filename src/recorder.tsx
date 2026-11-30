'use client'
// THE MIC: one round button that says everything about a take by itself, and takes no space beside it.
//
//   idle       the microphone
//   opening    a wait drawn while the browser opens the microphone
//   recording  red with a stop square, a ring that swells with the live input level, aria-pressed, and the
//              elapsed time (as a badge on the button, or in the box around it when the box shows it)
//   busy       a wait drawn while the words are written down (the field says so: `busy`)
//   done       a check, for a moment, when the words are in (the field says so: `done`)
// Everything else is a toast: a blocked microphone, a take too short to keep, and "No speech heard yet" when
// the input stays near silence for NO_SPEECH_MS while recording.
//
// Tap to start and tap again to stop, or hold to talk and let go to stop. Tap or hold is decided by how long
// the TAKE has run when the finger lifts, never by the time since the press (rules.ts, releaseIsTap). A
// cancelled touch never stops a take. The microphone is asked for inside the press itself, before anything
// is awaited, or iPhone Safari does not count the press as the gesture that may open it.
//
// The recording layer is `startTake`: by default @supersuit/suggest-a-change's, which writes every second of
// the take to the store as it is recorded, so a take the page is closed in the middle of can be made whole.
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { startTake as moduleStartTake } from '@supersuit/suggest-a-change/client'
import { BoxTrace } from './box-trace.js'
import { clock, MAX_SEC, micError, MIN_MS, releaseIsTap, silenceWatch } from './rules.js'
import type { VoiceStore } from './store.js'
import { voiceToast, type ToastFn } from './toast.js'
import { wordsWith, type VoiceFieldWords } from './words.js'

export interface Recorded { key: string; blob: Blob; ms: number }
export interface LiveTake {
  started: number
  /** The input's loudness now, 0 to 1, or null where the browser cannot measure it. */
  level?: () => number | null
  stop(): Promise<Recorded>
  cancel(): Promise<void>
}
export type StartTake = (store: VoiceStore, key: string, questionId: string) => Promise<LiveTake>
export const defaultStartTake: StartTake = (store, key, questionId) => moduleStartTake(store as never, key, questionId)

export type MicState = 'idle' | 'opening' | 'recording' | 'busy' | 'done'
export type MicSize = 'small' | 'large' | 'inline'
/** What a class function is told, so an app can draw each state its own way. */
export interface MicLook { shown: MicState; size: MicSize; recording: boolean; keyHint?: string }
type ClassFor = string | ((l: MicLook) => string)
export interface MicClassNames { button?: ClassFor; level?: ClassFor; spin?: ClassFor; stop?: ClassFor; clock?: ClassFor }
export interface MicReport { state: MicState; sec: number; tapped: boolean }

/** The default event a screen sends the mic's own button to work it from a key: `toggle` is a tap, `cancel`
 *  stops a take and keeps nothing. */
export const VOICE_KEY_EVENT = 'voice-field:key'
export const pressVoice = (mic: Element, what: 'toggle' | 'cancel', event = VOICE_KEY_EVENT) => mic.dispatchEvent(new CustomEvent(event, { detail: what }))

export interface RecorderProps {
  store: VoiceStore; questionId: string; takeKey: () => string; onTake(r: Recorded): void
  disabled?: boolean; busy?: boolean; done?: boolean; size?: MicSize; label?: string; startTake?: StartTake
  /** The key that works this mic, set as data-key-hint while idle so the app's CSS can draw it; absent, nothing is drawn. */
  keyHint?: string
  toast?: ToastFn; words?: Partial<VoiceFieldWords>
  /** The event name a screen sends to work this mic from a key (pressVoice). */
  keyEvent?: string
  /** Draw the elapsed time as a badge on the button. A box that shows the time itself turns this off. */
  badge?: boolean
  /** Told of every change of state and each new second, so the box around the mic can show them. */
  onState?(s: MicReport): void
  /** How the inline mic draws a wait: a ring (the default) or a trace round its own rounded square. */
  inlineWait?: 'ring' | 'trace'
  /** Extra classes for an app that draws the mic with its own CSS instead of the package's styles.css. */
  classNames?: MicClassNames
}

const cls = (base: string, extra: ClassFor | undefined, look: MicLook) => {
  const more = typeof extra === 'function' ? extra(look) : extra
  return more ? `${base} ${more}` : base
}

export function Recorder({ store, questionId, takeKey, onTake, disabled, busy = false, done = false, size = 'small', label, startTake = defaultStartTake, keyHint, toast = voiceToast, words: wordsIn, keyEvent = VOICE_KEY_EVENT, badge = true, onState, inlineWait = 'ring', classNames = {} }: RecorderProps) {
  const words = wordsWith(wordsIn)
  const [state, setState] = useState<'idle' | 'opening' | 'recording'>('idle')
  const [sec, setSec] = useState(0)
  const live = useRef<LiveTake | null>(null)
  const ring = useRef<HTMLSpanElement>(null)
  const pressing = useRef(false)
  const tapMode = useRef(false)
  const wantStop = useRef(false)
  const wantCancel = useRef(false)
  const btn = useRef<HTMLButtonElement>(null)
  const said = useRef({ toast, words })
  said.current = { toast, words }

  useEffect(() => () => { void live.current?.cancel() }, [])
  useEffect(() => {
    if (state !== 'recording') return
    const cur = live.current
    const heard = silenceWatch(cur?.started ?? Date.now())
    const iv = setInterval(() => {
      const now = Date.now()
      const s = (now - (cur?.started ?? now)) / 1000
      setSec(s)
      if (s >= MAX_SEC) { void stop(); return }
      const lvl = cur?.level?.()
      if (lvl == null) return
      ring.current?.style.setProperty('--lvl', String(Math.min(1, lvl * 6)))
      if (heard(lvl, now)) said.current.toast({ id: 'no-speech', text: said.current.words.noSpeech(), tone: 'warn' })
    }, 80)
    return () => clearInterval(iv)
  }, [state])

  async function start() {
    setSec(0); setState('opening'); wantStop.current = false; wantCancel.current = false
    try {
      live.current = await startTake(store, takeKey(), questionId)
      // Esc while the microphone was opening: the take is dropped the moment it exists.
      if (wantCancel.current) { wantCancel.current = false; const cur = live.current; live.current = null; setState('idle'); void cur?.cancel(); return }
      setState('recording')
      if (wantStop.current && !tapMode.current) void stop()
    } catch (e) {
      setState('idle')
      said.current.toast({ id: 'mic', text: micError(e, said.current.words), tone: 'warn', ms: 6000 })
    }
  }
  async function stop() {
    const cur = live.current
    if (!cur) { wantStop.current = true; return }
    live.current = null
    setState('idle')
    const r = await cur.stop()
    if (r.ms < MIN_MS || !r.blob.size) { void store.del('blobs', r.key); said.current.toast({ id: 'short', text: said.current.words.tooShort() }); return }
    onTake(r)
  }
  const down = (e: PointerEvent) => {
    e.preventDefault()
    if (disabled || busy) return
    if (state === 'recording' && tapMode.current) { tapMode.current = false; void stop(); return }
    if (state !== 'idle') return
    pressing.current = true; tapMode.current = false
    void start()
  }
  const up = () => {
    if (!pressing.current) return
    pressing.current = false
    if (tapMode.current) return
    // Still opening, or only just recording: that was a tap, and the take keeps going until the next one.
    if (releaseIsTap(live.current?.started, Date.now())) { tapMode.current = true; return }
    void stop()
  }
  // The phone took the touch away (a scroll, a system prompt). The take keeps going; a tap stops it.
  const cancel = () => {
    if (!pressing.current) return
    pressing.current = false
    tapMode.current = true
  }

  const keyed = useRef<(what: string) => void>(() => {})
  keyed.current = (what) => {
    if (what === 'toggle') {
      if (disabled || busy) return
      if (state === 'recording') { tapMode.current = false; void stop() } else if (state === 'idle') { tapMode.current = true; void start() }
      return
    }
    if (what !== 'cancel') return
    if (state === 'opening') { wantCancel.current = true; return }
    const cur = live.current
    if (!cur) return
    live.current = null
    tapMode.current = false
    setState('idle')
    void cur.cancel()
    said.current.toast({ id: 'rec-cancelled', text: said.current.words.cancelled() })
  }
  useEffect(() => {
    const el = btn.current
    if (!el) return
    const f = (e: Event) => keyed.current(String((e as CustomEvent).detail))
    el.addEventListener(keyEvent, f)
    return () => el.removeEventListener(keyEvent, f)
  }, [keyEvent])

  const recording = state === 'recording'
  const shown: MicState = recording ? 'recording' : state === 'opening' ? 'opening' : busy ? 'busy' : done ? 'done' : 'idle'
  const whole = Math.floor(sec)
  const report = useRef(onState)
  report.current = onState
  useEffect(() => { report.current?.({ state: shown, sec: whole, tapped: tapMode.current }) }, [shown, whole])

  const big = size === 'large'
  const inline = size === 'inline'
  const look: MicLook = { shown, size, recording, keyHint }
  const aria = recording ? words.recordingAria(clock(sec), tapMode.current)
    : shown === 'opening' ? words.opening() : shown === 'busy' ? words.writingDown() : (label ?? words.micLabel())
  const icon = big ? 30 : inline ? 20 : 22
  const waiting = shown === 'opening' || shown === 'busy'
  return (
    <button ref={btn} type="button" data-voice-control="" data-rec-state={shown} data-size={size} data-key-hint={keyHint && !recording ? keyHint : undefined}
      aria-label={aria} aria-pressed={recording} disabled={disabled || busy}
      onPointerDown={down} onPointerUp={up} onPointerCancel={cancel} onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (recording) void stop(); else if (state === 'idle') { tapMode.current = true; void start() } } }}
      className={cls('vf-mic', classNames.button, look)}
      style={{ WebkitUserSelect: 'none', WebkitTouchCallout: 'none', touchAction: 'none' } as CSSProperties}>
      {recording ? <span ref={ring} aria-hidden="true" className={cls('vf-level', classNames.level, look)} /> : null}
      {inline && inlineWait === 'trace' && waiting ? <BoxTrace tone={shown === 'busy' ? 'on' : 'rec'} /> : null}
      {waiting && !(inline && inlineWait === 'trace') ? <span aria-hidden="true" className={cls('vf-spin', classNames.spin, look)} /> : null}
      {recording ? <span aria-hidden="true" className={cls('vf-stop', classNames.stop, look)} />
        : shown === 'done'
          ? <svg width={icon} height={icon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
          : <svg width={icon} height={icon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>}
      {recording && badge ? <span data-rec-clock="" aria-hidden="true" className={cls('vf-clock-badge', classNames.clock, look)}>{clock(sec)}</span> : null}
    </button>
  )
}
