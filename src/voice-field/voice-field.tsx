'use client'
// ONE TEXT BOX THAT CAN ALSO BE SPOKEN, drawn as one box: the words, then a small mic, then Send when the screen
// gives one, all inside [data-voice-field]. While the mic records, the time shows in the box; while the words
// are written down, the box says so with a thin progress line; a recording that could not be sent stays in the
// box with play and remove (approved 2026-11-30). Anything else is a toast, so the box never squeezes.
//
// Never lose an idea:
// - A take is written to the store second by second while it is recorded (the mic's startTake).
// - A take the transcriber could not take is kept on the device: handed to the screen through onKept when the
//   screen keeps takes itself, else kept by this field (`vftakes:<id>`) and sent again on every open, when the
//   network comes back, and every 15 s while one waits. Its blob is deleted only once the transcriber answered.
// - With no transcriber at all (a hosted page with no computer behind it), every take is simply kept.
// - While a take is being written down the box is read-only and Send waits, so the heard words land on exactly
//   what was there when the mic was tapped (asked for 2026-11-29: "disable other input while transcription is
//   happening").
// - Typed words are saved on every keystroke (debounced, `vfdraft:<id>`) and put back on the next open, with
//   "Restored your unsent note". A screen that sends the words clears the draft (clearFieldDraft).
//
// The draft holds the person's unsent words, and nothing else:
// - The words a screen opens the field with are the screen's. An untouched box writes nothing and erases nothing.
// - A clear removes the draft at once, not a quarter second behind: the page may run no timer after it closes.
// - The page going to the background writes what is waiting, for the same reason.
//
// Keep the recording (keepAudio, asked for 2026-12-07: "in the back end we can decide whether we keep the audio or
// not"): a take that became words stays on the device, shown in the box, and Send hands the app the words AND every
// take in the box. Each take leaves the device only once the app's onSend resolves, which is the app saying its
// upload landed; a send that throws keeps them. Off by default: a take is deleted once it became words.
//
// Send the recording too (attachRecording: 'ask', approved 2026-12-08): the takes are kept as with keepAudio, and a
// "Send the recording too" check under the words, ticked by default (attachDefault), lets the person send the words
// alone. Unticked, the takes stay in the box faded so they can be ticked back; Send hands the app the words with no
// audio, and once that lands the takes leave the device, as a take that became words does without keepAudio.
import { useEffect, useRef, useState, type ComponentType, type CSSProperties, type ReactNode } from 'react'
import { Recorder, type MicReport, type MicState, type Recorded, type RecorderProps, type StartTake } from './recorder.js'
import { clock } from './rules.js'
import { SavedTake } from './saved-take.js'
import { dropField, fieldDraftKey, fieldTakesKey, forgetFieldTake, keepFieldTake, memberFieldId, newTakeKey, rememberMemberField, type KeptTake, type VoiceStore } from './store.js'
import { voiceToast, type ToastFn } from './toast.js'
import { wordsWith, type VoiceFieldWords } from './words.js'

/** Turn one take into words. Answer `{ refused }` for a take the transcriber will never take (it stays kept);
 *  THROW when it cannot be reached right now (the take is kept and sent again later). */
export type Transcribe = (key: string, blob: Blob, ms: number) => Promise<{ text: string; audio?: string } | { refused: string }>
/** Whether the transcriber can be reached. The default reads navigator.onLine. */
export interface Reach { mark(up: boolean): void; check(force?: boolean): Promise<boolean> }

export const DRAFT_MS = 250
export const RETRY_MS = 15_000

const defaultReach: Reach = { mark() {}, check: async () => typeof navigator === 'undefined' || navigator.onLine !== false }
const visuallyHidden: CSSProperties = { position: 'absolute', width: 1, height: 1, padding: 0, margin: -1, overflow: 'hidden', clip: 'rect(0,0,0,0)', whiteSpace: 'nowrap', border: 0 }

/** A recording handed to Send when the field keeps the audio: its store key, the audio, its type and how long it ran. */
export interface SentAudio { key: string; blob: Blob; type: string; ms: number }
/** What Send hands an app that keeps the audio. */
export interface VoiceSend { text: string; audio: SentAudio[] }

export interface VoiceFieldProps {
  /** Where drafts and recordings are kept until they are safe (store.ts). */
  store: VoiceStore
  /** Names this field's draft and kept recordings. One id per field, stable across visits. */
  id: string
  /** Who is signed in. Their draft and kept recordings are theirs alone: another member opening the same field on the
   *  same device sees an empty box, and what was kept with no member named is dropped (nobody can prove whose it is).
   *  forgetMemberDrafts(store, member) clears them at sign-out. An app with members always passes it. */
  member?: string
  label: string; value: string; onChange(v: string): void; placeholder?: string; multiline?: boolean
  /** A multiline field that opens this many lines tall, and grows to twelve. */
  rows?: number; type?: 'text' | 'search' | 'email'
  /** Turns a take into words. Absent, every take is kept on the device (a hosted page with no transcriber). */
  transcribe?: Transcribe
  /** A take that became words; `ms` is how long it ran. */
  onHeard?(h: { text: string; audio?: string; ms: number }): void
  /** The screen keeps takes itself. Without it, the field keeps them and shows them in the box. */
  onKept?(t: KeptTake): void
  /** Told when a take starts and stops being written down. */
  onHearing?(hearing: boolean): void
  disabled?: boolean
  /** Save typed words on the device as they are typed (off for a search, or a screen that saves its own draft). */
  persist?: boolean
  startTake?: StartTake
  /** A box that is the main thing on its screen is sent from inside itself: Send in the box, beside the mic.
   *  With keepAudio it is handed the words and the recordings, and the recordings leave the device once it resolves. */
  onSend?(sent?: VoiceSend): void | Promise<unknown>; sendDisabled?: boolean; sendLabel?: string
  /** Keep each recording with the words and hand both to onSend (above). Default false: a take is deleted once it became words. */
  keepAudio?: boolean
  /** 'ask': keep each take as keepAudio does, and draw a "Send the recording too" check while a take is in the box.
   *  Unticked, Send hands over the words only and the takes then leave the device. Default off. */
  attachRecording?: 'ask'
  /** Whether that check starts ticked. Default true. */
  attachDefault?: boolean
  /** Drawn inside the box before the words (a search magnifier). */
  leading?: ReactNode
  /** An app's own small buttons inside the box, beside the mic: a 44 px icon button with a name (add a picture). */
  tools?: ReactNode
  autoFocus?: boolean
  /** The key that works the mic, set on it as data-key-hint. */
  micKey?: string
  toast?: ToastFn
  words?: Partial<VoiceFieldWords>
  reach?: Reach
  /** Whether an error thrown by transcribe means the transcriber is away (then reach.mark(false)). Default: every error. */
  isUnreachable?(e: unknown): boolean
  /** Makes the key a take is stored under. */
  newKey?(): string
  /** Show the time, "Writing down what you said" and the waiting note inside the box. Default true. */
  status?: boolean
  /** Show recordings this field keeps inside the box, with play and remove. Default true. */
  savedTakes?: boolean
  /** The mic component, for an app that wraps the package's Recorder with its own defaults. */
  Mic?: ComponentType<RecorderProps>
  /** Extra classes on the box, the words and Send, for an app that draws them with its own CSS. */
  className?: string; inputClassName?: string; sendClassName?: string
  /** Extra classes on the label, which is always drawn visually hidden (an app's own `sr-only`, say). */
  labelClassName?: string
  retryMs?: number
}

export function VoiceField({ store, id: fieldId, member, label, value, onChange, placeholder, multiline = false, rows, type = 'text', transcribe, onHeard, onKept, onHearing, disabled, persist = true, startTake, onSend, sendDisabled, sendLabel, keepAudio = false, attachRecording, attachDefault = true, leading, tools, autoFocus, micKey, toast = voiceToast, words: wordsIn, reach = defaultReach, isUnreachable = () => true, newKey = newTakeKey, status = true, savedTakes = true, Mic = Recorder, className, inputClassName, sendClassName, labelClassName, retryMs = RETRY_MS }: VoiceFieldProps) {
  // The id everything is kept under: the member's own (store.ts memberFieldId). The DOM ids use it too, which is harmless.
  const id = memberFieldId(fieldId, member)
  useEffect(() => {
    if (!member) return
    void rememberMemberField(store, member, fieldId)
    void dropField(store, fieldId) // kept before members were named: shown to nobody, so not kept either
  }, [store, member, fieldId])
  const words = wordsWith(wordsIn)
  const [hearing, setHearingState] = useState(0)
  const [done, setDone] = useState(false)
  const [mic, setMic] = useState<MicReport>({ state: 'idle', sec: 0, tapped: false })
  const [kept, setKept] = useState<(KeptTake & { blob?: Blob })[]>([])
  const [sending, setSending] = useState(false)
  const [attach, setAttach] = useState(attachDefault)
  /** The takes are kept with the words: always with keepAudio, and with attachRecording until Send says otherwise. */
  const keeps = keepAudio || attachRecording === 'ask'
  const latest = useRef(value)
  latest.current = value
  const cb = useRef({ onChange, onHeard, onKept, onHearing, transcribe, toast, words, reach, isUnreachable })
  cb.current = { onChange, onHeard, onKept, onHearing, transcribe, toast, words, reach, isUnreachable }
  const area = useRef<HTMLTextAreaElement>(null)
  const draftTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  // Draft saving starts only once the saved draft has been read, or the empty field would erase it.
  const [draftRead, setDraftRead] = useState(!persist)
  // What the screen opened the field with, and whether the words have moved from it since.
  const opened = useRef(value)
  const touched = useRef(false)
  if (value !== opened.current) touched.current = true
  const inFlight = useRef(new Set<string>())
  const doneTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const later = useRef<() => void>(() => {})
  const mounted = useRef(true)
  useEffect(() => { mounted.current = true; return () => { mounted.current = false } }, [])

  const setHearing = (d: number) => setHearingState((h) => { const n = Math.max(0, h + d); if ((h > 0) !== (n > 0)) cb.current.onHearing?.(n > 0); return n })

  /** What this field keeps, read back for the box. */
  const showKept = useRef<() => Promise<void>>(async () => {})
  showKept.current = async () => {
    if (!savedTakes) return
    const list = (await store.get<KeptTake[]>('kv', fieldTakesKey(id))) ?? []
    const withBlobs = await Promise.all(list.map(async (t) => ({ ...t, blob: await store.get<Blob>('blobs', t.key) })))
    if (mounted.current) setKept(withBlobs)
  }

  /** One take to the transcriber. True once it has it (the blob then leaves the device). */
  async function send(r: KeptTake & { blob: Blob }, fromKept: boolean): Promise<boolean> {
    const run = cb.current.transcribe
    if (!run) { keep(r, fromKept, null); return false }
    if (inFlight.current.has(r.key)) return false
    inFlight.current.add(r.key)
    setHearing(1)
    try {
      const h = await run(r.key, r.blob, r.ms)
      if ('refused' in h) { keep(r, fromKept, cb.current.words.refused(h.refused)); return false }
      // The transcriber has it: the words go in first, then the device's copy goes, unless the app keeps the
      // audio, when the take stays in the box, marked heard, until Send's upload lands.
      if (keeps) void keepFieldTake(store, id, { key: r.key, ms: r.ms, heard: true }).then(() => showKept.current())
      else {
        void store.del('blobs', r.key)
        if (fromKept) void forgetFieldTake(store, id, r.key).then(() => showKept.current())
      }
      cb.current.onHeard?.({ ...h, ms: r.ms })
      if (h.text) {
        cb.current.onChange([latest.current.trim(), h.text].filter(Boolean).join(' '))
        setDone(true)
        if (doneTimer.current) clearTimeout(doneTimer.current)
        doneTimer.current = setTimeout(() => setDone(false), 1500)
      } else cb.current.toast({ id: `nowords-${r.key}`, text: cb.current.words.noWords() })
      return true
    } catch (e) {
      if (cb.current.isUnreachable(e)) cb.current.reach.mark(false)
      keep(r, fromKept, cb.current.words.kept())
      return false
    } finally { inFlight.current.delete(r.key); setHearing(-1) }
  }
  function keep(r: KeptTake, fromKept: boolean, said: string | null) {
    if (cb.current.onKept) {
      cb.current.onKept({ key: r.key, ms: r.ms })
      if (fromKept) void forgetFieldTake(store, id, r.key).then(() => showKept.current())
    } else if (!fromKept) void keepFieldTake(store, id, { key: r.key, ms: r.ms }).then(() => { void showKept.current(); if (cb.current.transcribe) later.current() })
    if (said) cb.current.toast({ id: 'kept', text: said })
  }
  async function remove(key: string) {
    await store.del('blobs', key)
    await forgetFieldTake(store, id, key)
    await showKept.current()
  }

  // Takes this field kept (or the page was closed in the middle of): sent again whenever the transcriber may be back.
  const canSend = Boolean(transcribe)
  useEffect(() => {
    let live = true
    let timer: ReturnType<typeof setTimeout> | null = null
    let first = true
    void showKept.current()
    async function retry() {
      if (!live || !canSend) return
      const list = (await store.get<KeptTake[]>('kv', fieldTakesKey(id))) ?? []
      if (first && list.some((t) => !t.heard)) cb.current.toast({ id: 'restored', text: cb.current.words.restored() })
      const wasFirst = first
      first = false
      let left = 0
      for (const t of list) {
        if (t.heard) continue
        const blob = await store.get<Blob>('blobs', t.key)
        if (!blob) { await forgetFieldTake(store, id, t.key); continue }
        // A take kept because the transcriber was away is only retried when it answers: no toast storm.
        if (!wasFirst && !(await cb.current.reach.check(true))) { left++; continue }
        if (!live) return
        if (!(await send({ ...t, blob }, true)) && !cb.current.onKept) left++
      }
      if (live && left && !timer && list.some((t) => !t.heard)) timer = setTimeout(() => { timer = null; void retry() }, retryMs)
    }
    later.current = () => { if (live && !timer) timer = setTimeout(() => { timer = null; void retry() }, retryMs) }
    void retry()
    const again = () => { if (timer) clearTimeout(timer); timer = null; void retry() }
    addEventListener('online', again)
    const vis = () => { if (document.visibilityState === 'visible') again() }
    document.addEventListener('visibilitychange', vis)
    return () => { live = false; if (timer) clearTimeout(timer); removeEventListener('online', again); document.removeEventListener('visibilitychange', vis) }
  }, [store, id, canSend, retryMs])

  // The typed words, back from the device's copy on open.
  useEffect(() => {
    if (!persist) return
    let live = true
    void store.get<string>('kv', fieldDraftKey(id)).then((d) => {
      if (!live) return
      if (d && d.trim() && !latest.current.trim()) { cb.current.onChange(d); cb.current.toast({ id: 'restored', text: cb.current.words.restored() }) }
      setDraftRead(true)
    })
    return () => { live = false }
  }, [store, id, persist])
  // ...and saved on every keystroke, a quarter second behind; written at once if the field goes away.
  const write = () => {
    draftTimer.current = null
    if (!touched.current) return
    const v = latest.current
    void (v.trim() && v !== opened.current ? store.put('kv', fieldDraftKey(id), v) : store.del('kv', fieldDraftKey(id)))
  }
  useEffect(() => {
    if (!persist || !draftRead) return
    if (draftTimer.current) clearTimeout(draftTimer.current)
    if (touched.current && !value.trim()) write()
    else draftTimer.current = setTimeout(write, DRAFT_MS)
  }, [value, persist, draftRead])
  useEffect(() => {
    if (!persist) return
    const flush = () => { if (draftTimer.current) { clearTimeout(draftTimer.current); write() } }
    const hidden = () => { if (document.visibilityState === 'hidden') flush() }
    document.addEventListener('visibilitychange', hidden)
    addEventListener('pagehide', flush)
    return () => { document.removeEventListener('visibilitychange', hidden); removeEventListener('pagehide', flush) }
  }, [store, id, persist])
  useEffect(() => () => { if (draftTimer.current) { clearTimeout(draftTimer.current); write() } if (doneTimer.current) clearTimeout(doneTimer.current) }, [])

  // A note grows with what is typed, up to its CSS max-height, then scrolls inside itself.
  useEffect(() => {
    const el = area.current
    if (!el) return
    el.style.height = 'auto'
    const max = parseFloat(getComputedStyle(el).maxHeight) || Infinity
    el.style.height = `${Math.min(el.scrollHeight || 0, max) || ''}px`
    if (!el.scrollHeight) el.style.height = ''
    // A kept recording shrinks the empty box's floor, so its height is measured again when one comes or goes.
  }, [value, kept.length])

  const held = hearing > 0
  const typed = (v: string) => { if (!held) onChange(v) }
  const boxState: MicState = mic.state === 'recording' || mic.state === 'opening' ? mic.state : held ? 'busy' : 'idle'
  const waitingOnline = canSend && kept.some((t) => !t.heard)
  const asking = attachRecording === 'ask' && savedTakes && kept.length > 0
  const attaching = keepAudio || (attachRecording === 'ask' && attach)
  /** Send: without kept takes, the app's own; with them, the words and (when attached) every take in the box. The takes
   *  in the box leave the device once it lands: sent ones because the app has them, unticked ones because the person
   *  chose the words alone. */
  async function sendNow() {
    if (!onSend) return
    if (!keeps) { onSend(); return }
    const inBox = kept.filter((t) => t.blob)
    const audio: SentAudio[] = attaching ? inBox.map((t) => ({ key: t.key, blob: t.blob!, type: t.blob!.type, ms: t.ms })) : []
    setSending(true)
    try {
      await onSend({ text: latest.current, audio })
      for (const t of inBox) { await store.del('blobs', t.key); await forgetFieldTake(store, id, t.key) }
      await showKept.current()
      if (mounted.current) setAttach(attachDefault)
    } catch { /* not landed: every take stays on the device and in the box */ } finally { if (mounted.current) setSending(false) }
  }
  const hasAudio = attaching && kept.length > 0
  const inputCls = `vf-input${inputClassName ? ` ${inputClassName}` : ''}`
  const statusLine = !status ? null
    : mic.state === 'recording'
      ? <><span className="vf-dot" aria-hidden="true" /><span className="vf-clock" data-rec-clock="">{clock(mic.sec)}</span><span>{mic.tapped ? words.tapToStop() : words.letGoToStop()}</span></>
      : held ? <span>{words.writingDown()}</span>
        : waitingOnline
          ? <><svg className="vf-cloud" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 18h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.2 9.1 4.5 4.5 0 0 0 7 18z" /><path d="M12 11v3M12 16.5v.01" /></svg><span>{words.waitingOnline()}</span></>
          : null
  return (
    <div data-voice-field="" data-composer="" data-state={boxState} data-multiline={multiline ? '' : undefined} data-has-takes={savedTakes && kept.length ? '' : undefined} data-asking={asking ? '' : undefined}
      className={`vf-box${className ? ` ${className}` : ''}`}>
      {leading}
      <label htmlFor={`vf-${id}`} style={visuallyHidden} className={`vf-label${labelClassName ? ` ${labelClassName}` : ''}`}>{label}</label>
      {savedTakes && kept.length ? (
        <div className="vf-takes" data-off={asking && !attach ? '' : undefined}>
          {kept.map((t) => <SavedTake key={t.key} blob={t.blob} ms={t.ms} words={words} onRemove={() => void remove(t.key)} />)}
        </div>
      ) : null}
      {multiline
        ? <textarea ref={area} id={`vf-${id}`} rows={rows ?? 1} value={value} placeholder={placeholder} onChange={(e) => typed(e.target.value)} readOnly={held} aria-busy={held || undefined}
            data-rows={rows || undefined} style={rows ? { minHeight: `${rows * 1.5 + 1.25}rem` } : undefined} className={inputCls} />
        : <input id={`vf-${id}`} type={type} value={value} placeholder={placeholder} onChange={(e) => typed(e.target.value)} readOnly={held} aria-busy={held || undefined} className={inputCls} autoFocus={autoFocus}
            enterKeyHint={type === 'search' ? 'search' : undefined} autoComplete={type === 'search' ? 'off' : undefined} />}
      {asking ? (
        <label className="vf-attach">
          <input type="checkbox" className="vf-attach-input" checked={attach} onChange={(e) => setAttach(e.target.checked)} />
          <span className="vf-attach-chip">
            <span className="vf-attach-box" aria-hidden="true"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></span>
            {words.attach()}
          </span>
        </label>
      ) : null}
      {status ? <div className="vf-status" role="status" aria-live="polite">{statusLine}</div> : null}
      {status && held ? <div className="vf-progress" aria-hidden="true"><i /></div> : null}
      {tools != null ? <div className="vf-tools">{tools}</div> : null}
      <Mic store={store} questionId={`field:${id}`} takeKey={newKey} startTake={startTake} size="inline"
        onTake={(r: Recorded) => void send(r, false)} disabled={disabled} busy={held} done={done} label={words.say(label)} keyHint={micKey}
        toast={toast} words={wordsIn} badge={!status} onState={setMic} />
      {onSend ? (
        <button type="button" data-composer-send="" aria-label={sendLabel ?? words.send()} onClick={() => void sendNow()} disabled={(sendDisabled && !hasAudio) || held || sending}
          className={`vf-send${sendClassName ? ` ${sendClassName}` : ''}`}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 19V5M5.5 11.5L12 5l6.5 6.5" /></svg>
        </button>
      ) : null}
    </div>
  )
}
