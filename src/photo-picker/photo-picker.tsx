'use client'
// PICK SEVERAL PHOTOS, SEE THEM AS A GRID, ADD ONE CAPTION, AND SEND (spec approved 2026-12-02). The app says where
// the photos go: it gives an async send(photo, progress) for each photo. The part does the picking, the grid, the
// caption (the library's voice field), the sending (three at once, each with its own progress) and the retry (only
// the photos that failed, each with the same key on every try, so a photo that was sent is never sent twice).
// On a phone the app puts it in the app shell's sheet (4 columns); from 1024 px the sheet is a dialog, the grid has
// 5 columns and photos can be dropped onto it. The part reads the shell's breakpoint; it has none of its own.
// Not in version 1: keeping picked photos on the phone until they are sent (needs on-device storage).
// Changed 2026-12-03 (gaps found moving the First Years and Us templates): the caption can be left out
// (`caption={false}`); a send that throws an Error with a message shows that message; `accept` lets an app take videos
// (shown by their name, not a frame); `capture` asks for the camera first; `fields` holds the app's own fields.
// Changed 2026-12-03 again, for 0.6.0 (the Us album upload sheet): `sendBlocked` holds Send off with the app's reason
// beside it; `onChange` hears the picked files on every change; a video with no type (iPhones give none) is known by
// its extension; a video tile shows a poster frame and its length when the browser draws one quickly, else the icon
// and the name; the caption takes the brand theme's colours (styles.css).
// Changed 2026-12-03 for 0.6.1 (sticky actions): the status line, the reason Send is held and the buttons are one
// action row that sticks to the foot of the sheet's or dialog's scroll area, so the app's fields never push Send out
// of view; Add more moves beside the count line when it would otherwise start a row of its own; a video tile with a
// poster frame carries a small play mark.
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent, type KeyboardEvent, type ReactNode } from 'react'
import { useDesktop, useShell } from '../page-header/shell-context.js'
import { VoiceField, type VoiceFieldProps } from '../voice-field/voice-field.js'
import { memoryStore } from '../voice-field/store.js'

export interface PhotoToSend {
  /** The photo, made ready (turned the right way up; redrawn as a JPEG only when it is not one or is over 25 MB). */
  file: Blob
  /** The picked file's name. */
  name: string
  /** The same on every try, so the app can refuse a second copy. */
  key: string
  /** Its place in the grid, from 0. */
  index: number
  /** The one caption for the whole batch. The app decides whether it becomes one post or one per photo. */
  caption: string
}
/** Send one photo. Report progress as a fraction from 0 to 1. Throw (or reject) when it did not send: an Error with a
 *  message (the server's reason, in words for the person) is shown on the status line after the default words. */
export type SendPhoto = (photo: PhotoToSend, progress: (fraction: number) => void) => Promise<void>

export interface PhotoPickerWords {
  title: string
  add: string
  hint: (max: number) => string
  more: string
  count: (n: number) => string
  leftOut: (n: number, max: number) => string
  unreadable: (n: number) => string
  notPhotos: (n: number) => string
  remove: (n: number) => string
  grid: string
  photo: (n: number) => string
  video: (n: number) => string
  captionLabel: string
  caption: string
  send: (verb: string, n: number) => string
  cancel: string
  progress: (sent: number, n: number) => string
  keepOpen: string
  sending: string
  sent: string
  notSent: string
  failed: (n: number) => string
  retry: (n: number) => string
  allSent: (n: number) => string
  done: string
  retake: string
  drop: (n: number) => string
  dropUnder: (max: number) => string
}
const photos = (n: number) => `${n} ${n === 1 ? 'photo' : 'photos'}`
export const defaultPhotoPickerWords: PhotoPickerWords = {
  title: 'Add photos',
  add: 'Add photos',
  hint: (max) => `Pick up to ${max} at a time.`,
  more: 'Add more',
  count: photos,
  leftOut: (n, max) => `${n} left out: ${max} at a time.`,
  unreadable: (n) => (n === 1 ? '1 photo could not be read, so it was left out.' : `${n} photos could not be read, so they were left out.`),
  notPhotos: (n) => (n === 1 ? '1 file was not a photo, so it was left out.' : `${n} files were not photos, so they were left out.`),
  remove: (n) => `Remove photo ${n}`,
  grid: 'Chosen photos',
  photo: (n) => `Photo ${n}`,
  video: (n) => `Video ${n}`,
  captionLabel: 'Caption',
  caption: 'Add a caption, if you want',
  send: (verb, n) => `${verb} ${photos(n)}`,
  cancel: 'Cancel',
  progress: (sent, n) => `${sent} of ${n} sent`,
  keepOpen: 'Keep this open until it finishes.',
  sending: 'Sending',
  sent: 'Sent',
  notSent: 'Not sent',
  failed: (n) => `${n} did not send. The rest are in.`,
  retry: (n) => `Try ${n} again`,
  allSent: (n) => `Sent ${photos(n)}.`,
  done: 'Done',
  retake: 'Retake',
  drop: (n) => `Drop to add ${photos(n)}`,
  dropUnder: (max) => `Or choose photos from this computer. Up to ${max} at a time.`,
}

/** The limit when the app sets none. */
export const MAX_PHOTOS = 10
/** Photos sent at once. */
export const SEND_AT_ONCE = 3
export const READY_EDGE = 4096
export const READY_QUALITY = 0.92
export const READY_MAX_BYTES = 25 * 1024 * 1024

/** The picker's `accept` when the app sets none: photos only. */
export const PHOTOS_ONLY = 'image/*'

/** Video types by extension, for a file the phone hands over with no type (an iPhone's .MOV often has none). */
export const VIDEO_TYPES: Readonly<Record<string, string>> = {
  mov: 'video/quicktime', qt: 'video/quicktime', mp4: 'video/mp4', m4v: 'video/x-m4v', hevc: 'video/hevc', webm: 'video/webm',
  '3gp': 'video/3gpp', '3g2': 'video/3gpp2', mkv: 'video/x-matroska', avi: 'video/x-msvideo', mpg: 'video/mpeg', mpeg: 'video/mpeg', ogv: 'video/ogg',
}
const extension = (f: Blob) => { const n = (f as File).name ?? ''; const i = n.lastIndexOf('.'); return i < 0 ? '' : n.slice(i + 1).toLowerCase() }
/** The file's type, or for a file with none, the video type its extension names ('' when it names none). */
const typeOf = (f: Blob) => (f.type || VIDEO_TYPES[extension(f)] || '').toLowerCase()
/** Whether a file is a video: by its type, or by its extension when it has no type. */
export const isVideo = (f: Blob) => typeOf(f).startsWith('video/')
/** A file with no type, handed over with the video type its extension names, so the app's upload says what it is. */
const typed = (f: File) => (f.type || !typeOf(f) ? f : new File([f], f.name, { type: typeOf(f), lastModified: f.lastModified }))
const isImage = (f: Blob) => !isVideo(f) && (!f.type || f.type.startsWith('image/'))

/** Whether a file is one the input's `accept` list takes: a MIME type (`image/jpeg`), a family (`video/*`) or an
 *  extension (`.heic`). A file with no type passes a MIME entry, so the decoder decides, as the browser's own picker
 *  would let it through. */
export function accepts(file: File, accept: string = PHOTOS_ONLY): boolean {
  const tokens = accept.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean)
  const type = typeOf(file)
  const name = (file.name || '').toLowerCase()
  return tokens.some((t) => {
    if (t.startsWith('.')) return name.endsWith(t)
    if (!type) return t.includes('/')
    return t.endsWith('/*') ? type.startsWith(t.slice(0, -1)) : type === t
  })
}

/** Whether the browser can open this photo (a broken file, or a HEIC it cannot decode, cannot). A file that is not a
 *  picture (a video) is not decoded here, so it counts as readable. */
export async function canRead(file: File): Promise<boolean> {
  if (!isImage(file)) return true
  if (typeof createImageBitmap !== 'function') return true
  try { const b = await createImageBitmap(file); b.close?.(); return true } catch { return false }
}

/** Make a photo ready to send: a JPEG of 25 MB or less goes as it is; anything else is turned the right way up and
 *  redrawn as a JPEG (quality 0.92, longest edge 4096 px). Where the browser cannot redraw, the file goes as it is. */
export async function readyPhoto(file: File): Promise<Blob> {
  if (!isImage(file)) return file
  if (file.type === 'image/jpeg' && file.size <= READY_MAX_BYTES) return file
  if (typeof createImageBitmap !== 'function' || typeof document === 'undefined') return file
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
    const scale = Math.min(1, READY_EDGE / Math.max(bmp.width, bmp.height))
    const c = document.createElement('canvas')
    c.width = Math.round(bmp.width * scale)
    c.height = Math.round(bmp.height * scale)
    const ctx = c.getContext('2d')
    if (!ctx) { bmp.close(); return file }
    ctx.drawImage(bmp, 0, 0, c.width, c.height)
    bmp.close()
    return await new Promise<Blob>((res) => c.toBlob((b) => res(b ?? file), 'image/jpeg', READY_QUALITY))
  } catch { return file }
}

/** A video's poster frame (a data URL) and its length in seconds, each only when the browser gave it. */
export interface VideoPoster { url?: string; seconds?: number }
/** How long the default poster waits for the browser before it gives up and the tile keeps its icon. */
export const POSTER_TIMEOUT_MS = 1500
const POSTER_EDGE = 320

/** A video's length as the phone shows it: "0:05", "1:12", "1:02:05". */
export function videoLength(seconds: number): string {
  const t = Math.max(0, Math.round(seconds))
  const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60
  const two = (n: number) => String(n).padStart(2, '0')
  return h ? `${h}:${two(m)}:${two(s)}` : `${m}:${two(s)}`
}

/** Draw a video's poster frame, when the browser can do it quickly: load its metadata (which gives the length), seek
 *  to 0.1 s, draw that frame to a small canvas. Gives up after `timeoutMs` (1.5 s) and on any error, resolving with
 *  what it has, so the tile keeps its icon and name. Never rejects. A frame that comes out all black (Safari can
 *  draw before the frame is decoded) counts as no frame. */
export function videoPoster(file: Blob, o: { timeoutMs?: number; at?: number } = {}): Promise<VideoPoster> {
  if (typeof document === 'undefined' || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') return Promise.resolve({})
  return new Promise<VideoPoster>((resolve) => {
    let src = ''
    let v: HTMLVideoElement | null = null
    let seconds: number | undefined
    let settled = false
    const finish = (url?: string) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      // Let go of the video before freeing its URL: without load() after the src goes, Chromium keeps its pending
      // range requests against the freed blob and logs ERR_FILE_NOT_FOUND (issue #1).
      if (v) { v.onloadedmetadata = v.onseeked = v.onerror = null; v.removeAttribute('src'); try { v.load() } catch { /* nothing to let go of */ } }
      unpreview(src)
      resolve({ ...(url ? { url } : {}), ...(seconds != null ? { seconds } : {}) })
    }
    const timer = setTimeout(() => finish(), o.timeoutMs ?? POSTER_TIMEOUT_MS)
    try {
      v = document.createElement('video')
      v.muted = true
      v.playsInline = true
      v.preload = 'metadata'
      v.setAttribute('muted', '')
      v.setAttribute('playsinline', '')
      v.onerror = () => finish()
      v.onloadedmetadata = () => {
        const d = v!.duration
        if (Number.isFinite(d) && d > 0) seconds = d
        try { v!.currentTime = Math.min(o.at ?? 0.1, (seconds ?? 0.2) / 2) } catch { finish() }
      }
      v.onseeked = () => {
        try {
          const w = v!.videoWidth, h = v!.videoHeight
          if (!w || !h) return finish()
          const scale = Math.min(1, POSTER_EDGE / Math.max(w, h))
          const c = document.createElement('canvas')
          c.width = Math.max(1, Math.round(w * scale))
          c.height = Math.max(1, Math.round(h * scale))
          const g = c.getContext('2d')
          if (!g) return finish()
          g.drawImage(v!, 0, 0, c.width, c.height)
          const px = g.getImageData(0, 0, c.width, c.height).data
          let lit = false
          for (let i = 0; i < px.length && !lit; i += 16) lit = px[i] > 8 || px[i + 1] > 8 || px[i + 2] > 8
          finish(lit ? c.toDataURL('image/jpeg', 0.8) : undefined)
        } catch { finish() }
      }
      src = URL.createObjectURL(file)
      v.src = src
    } catch { finish() }
  })
}

const newKey = () => (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `p-${Date.now()}-${Math.random().toString(36).slice(2)}`)
const preview = (f: File) => (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function' ? URL.createObjectURL(f) : '')
const unpreview = (u: string) => { if (u && typeof URL.revokeObjectURL === 'function') URL.revokeObjectURL(u) }

export interface PhotoPickerProps {
  /** Sends one photo. Called for three photos at once. */
  send: SendPhoto
  /** The caption's voice field: its store and id (and a transcriber, to let the caption be said). Without it the
   *  caption keeps its draft in memory only. */
  voice?: Pick<VoiceFieldProps, 'store' | 'id'> & Partial<Omit<VoiceFieldProps, 'label' | 'value' | 'onChange' | 'placeholder' | 'multiline' | 'disabled'>>
  /** `false` leaves the caption field out, and every photo sends with an empty caption. Default true. */
  caption?: boolean
  /** The input's accept list. Default `image/*`, photos only; `image/*,video/*` takes videos too. A file outside it is
   *  left out and counted. */
  accept?: string
  /** Ask the phone to open its camera first: `environment` (the back camera) or `user` (the front one). Default none. */
  capture?: 'environment' | 'user'
  /** The app's own fields for the batch (a "Just us" switch), drawn under the caption once something is picked. */
  fields?: ReactNode
  /** How many photos at a time. Default 10. 1 shows one larger preview and Retake. */
  max?: number
  /** The verb on the button: "Send" by default ("Send 3 photos"). */
  verb?: string
  /** Done was tapped. The picker never closes on its own. */
  onDone?: () => void
  onCancel?: () => void
  /** Told when sending starts and ends: while busy the app keeps the sheet from closing by a swipe or a scrim tap. */
  onBusyChange?: (busy: boolean) => void
  /** Whether a photo can be read. Default: the browser decodes it. */
  decode?: (file: File) => Promise<boolean>
  /** Makes a photo ready to send. Default readyPhoto. */
  prepare?: (file: File) => Promise<Blob>
  /** Holds Send (and Try again) off, with this reason beside it: "Pick a moment first." The button stays in the
   *  tab order and is read with the reason. Unset or empty lets it go. */
  sendBlocked?: string
  /** Told the picked files, in grid order, whenever they change: an add (after the limit's trim), a remove, a
   *  Retake. Not for a send. */
  onChange?: (files: File[]) => void
  /** Draws a video's poster frame and length. Default videoPoster; until it answers, and when it gives no frame, the
   *  tile shows the video icon and the name. */
  poster?: (file: File) => Promise<VideoPoster>
  /** Makes each photo's key. */
  newKey?: () => string
  words?: Partial<PhotoPickerWords>
  className?: string
}

type Status = 'ready' | 'sending' | 'sent' | 'failed'
interface Item { id: string; key: string; file: File; url: string; status: Status; progress: number; reason?: string }
type Note = { kind: 'leftOut' | 'unreadable' | 'notPhotos'; n: number } | null

const PhotoIcon = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3" /><circle cx="9" cy="10" r="1.6" /><path d="m21 16-5-5-8 8" /></svg>
)
/** A video in the grid: its poster frame and length once the browser gives them, the icon and the name till then. */
function VideoTile({ file, label, poster }: { file: File; label: string; poster: VideoPoster | undefined }) {
  const length = poster?.seconds != null ? videoLength(poster.seconds) : null
  return (
    <span className="ss-photos-video" role="img" aria-label={length ? `${label}, ${length}` : label} data-poster={poster?.url ? '' : undefined}>
      {poster?.url
        ? <><img src={poster.url} alt="" /><span className="ss-photos-play" aria-hidden="true"><Play /></span></>
        : <><VideoIcon /><span className="ss-photos-name">{file.name}</span></>}
      {length && <span className="ss-photos-length" aria-hidden="true">{length}</span>}
    </span>
  )
}
const VideoIcon = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="6" width="13" height="12" rx="2.5" /><path d="m16 10.5 5-3v9l-5-3" /></svg>
)
const Play = () => <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" /></svg>
const Plus = () => <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
const Cross = () => <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
const Tick = () => <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
const Alert = () => <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7.5v5.5M12 16.5h.01" /></svg>

export function PhotoPicker(p: PhotoPickerProps) {
  const w = { ...defaultPhotoPickerWords, ...p.words }
  const max = Math.max(1, p.max ?? MAX_PHOTOS)
  const single = max === 1
  const verb = p.verb ?? 'Send'
  const withCaption = p.caption !== false
  const accept = p.accept ?? PHOTOS_ONLY
  const ownId = `ss-photos-caption-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const ownStore = useMemo(() => memoryStore(), [])
  const voice = p.voice ?? { store: ownStore, id: ownId }
  const shell = useShell()
  const windowDesktop = useDesktop()
  const desktop = shell.inShell ? shell.desktop : windowDesktop

  const [items, setItems] = useState<Item[]>([])
  const [note, setNote] = useState<Note>(null)
  const [caption, setCaption] = useState('')
  const [running, setRunning] = useState(false)
  const [drag, setDrag] = useState<number | null>(null)
  const [posters, setPosters] = useState<Record<string, VideoPoster>>({})
  const blocked = p.sendBlocked ? p.sendBlocked : null
  const blockedId = `ss-photos-blocked-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const asked = useRef(new Set<string>())
  const told = useRef<string | null>(null)
  const root = useRef<HTMLDivElement>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const focusAfter = useRef<number | null>(null)
  const seq = useRef(0)
  const latest = useRef(items)
  latest.current = items
  const cb = useRef(p)
  cb.current = p

  // Previews are freed when the part goes.
  useEffect(() => () => { for (const it of latest.current) unpreview(it.url) }, [])
  // The app hears when sending starts and ends.
  useEffect(() => { cb.current.onBusyChange?.(running) }, [running])
  // Leaving the page while photos send asks first.
  useEffect(() => {
    if (!running) return
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [running])
  // After a remove, focus goes to the next photo's remove button, or Add more, or Add photos.
  useLayoutEffect(() => {
    const i = focusAfter.current
    if (i == null) return
    focusAfter.current = null
    const r = root.current
    if (!r) return
    const removes = r.querySelectorAll<HTMLElement>('.ss-photos-remove')
    ;(removes[i] ?? r.querySelector<HTMLElement>('.ss-photos-more') ?? r.querySelector<HTMLElement>('.ss-photos-add') ?? removes[removes.length - 1])?.focus()
  }, [items])

  // The app hears the picked files whenever the set changes (not when a status changes).
  const ids = items.map((it) => it.id).join(' ')
  useEffect(() => {
    if (told.current === null) { told.current = ids; return }
    if (told.current === ids) return
    told.current = ids
    cb.current.onChange?.(latest.current.map((it) => it.file))
  }, [ids])
  // Each video asks once for its poster frame, after it shows: picking never waits on it.
  useEffect(() => {
    for (const it of items) {
      if (asked.current.has(it.id) || !isVideo(it.file)) continue
      asked.current.add(it.id)
      Promise.resolve()
        .then(() => (cb.current.poster ?? videoPoster)(it.file))
        .then((got) => { if (got && (got.url || got.seconds != null)) setPosters((now) => ({ ...now, [it.id]: got })) }, () => {})
    }
  }, [items])

  const phase = !items.length ? 'empty'
    : running ? 'sending'
    : items.every((it) => it.status === 'sent') ? 'sent'
    : items.some((it) => it.status === 'failed') ? 'failed'
    : 'ready'

  async function add(list: File[]) {
    if (running) return
    const images = list.filter((f) => accepts(f, accept))
    const notPhotos = list.length - images.length
    const readable = await Promise.all(images.map((f) => (p.decode ?? canRead)(f)))
    const ok = images.filter((_, i) => readable[i])
    const unreadable = images.length - ok.length
    const room = single ? 1 : max - latest.current.length
    const kept = ok.slice(0, Math.max(0, room))
    const leftOut = ok.length - kept.length
    setNote(leftOut ? { kind: 'leftOut', n: leftOut } : unreadable ? { kind: 'unreadable', n: unreadable } : notPhotos ? { kind: 'notPhotos', n: notPhotos } : null)
    if (!kept.length) return
    const fresh = kept.map((file): Item => ({ id: `ss-photo-${++seq.current}`, key: newKeyOf(), file, url: preview(file), status: 'ready', progress: 0 }))
    setItems((now) => {
      if (single) { for (const it of now) unpreview(it.url); return fresh }
      return [...now, ...fresh]
    })
  }
  const newKeyOf = () => (p.newKey ?? newKey)()

  function remove(i: number) {
    const it = items[i]
    unpreview(it.url)
    asked.current.delete(it.id)
    setPosters((now) => { if (!(it.id in now)) return now; const { [it.id]: _, ...rest } = now; return rest })
    setNote(null)
    focusAfter.current = i
    setItems(items.filter((_, j) => j !== i))
  }

  async function run(ids: string[]) {
    if (!ids.length) return
    setRunning(true)
    const set = (id: string, patch: Partial<Item>) => setItems((now) => now.map((it) => (it.id === id ? { ...it, ...patch } : it)))
    setItems((now) => now.map((it) => (ids.includes(it.id) ? { ...it, status: 'sending', progress: 0, reason: undefined } : it)))
    const queue = [...ids]
    const text = withCaption ? caption : ''
    const worker = async () => {
      for (let id = queue.shift(); id != null; id = queue.shift()) {
        const index = latest.current.findIndex((it) => it.id === id)
        const it = latest.current[index]
        if (!it) continue
        try {
          const file = await (cb.current.prepare ?? readyPhoto)(typed(it.file))
          await cb.current.send({ file, name: it.file.name, key: it.key, index, caption: text }, (f) => set(id, { progress: Math.max(0, Math.min(1, f)) }))
          set(id, { status: 'sent', progress: 1 })
        } catch (e) {
          set(id, { status: 'failed', reason: e instanceof Error && e.message.trim() ? e.message.trim() : undefined })
        }
      }
    }
    await Promise.all(Array.from({ length: Math.min(SEND_AT_ONCE, ids.length) }, worker))
    setRunning(false)
  }

  const pickFrom = (e: ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files ?? [])]
    e.target.value = ''
    void add(files)
  }
  const open = () => fileInput.current?.click()
  const hasFiles = (e: DragEvent) => !!e.dataTransfer && [...(e.dataTransfer.types ?? [])].includes('Files')
  const dragOn = (e: DragEvent) => {
    if (!desktop || running || !hasFiles(e)) return
    e.preventDefault()
    const n = [...(e.dataTransfer.items ?? [])].filter((x) => x.kind === 'file').length
    setDrag(n || 1)
  }
  const dragOff = (e: DragEvent) => {
    const to = e.relatedTarget as Node | null
    if (!to || !root.current?.contains(to)) setDrag(null)
  }
  const drop = (e: DragEvent) => {
    if (!desktop || running || !hasFiles(e)) return
    e.preventDefault()
    setDrag(null)
    void add([...(e.dataTransfer.files ?? [])])
  }
  const keys = (e: KeyboardEvent) => { if (running && e.key === 'Escape') { e.preventDefault(); e.stopPropagation() } }

  const sentCount = items.filter((it) => it.status === 'sent').length
  const failed = items.filter((it) => it.status === 'failed')
  // The reasons the app's send gave, each said once.
  const reasons = [...new Set(failed.map((it) => it.reason).filter((r): r is string => !!r))]
  const noteText = note ? (note.kind === 'leftOut' ? w.leftOut(note.n, max) : note.kind === 'unreadable' ? w.unreadable(note.n) : w.notPhotos(note.n)) : null
  const canEdit = phase === 'ready'
  // Add more: a cell where it shares a row with photos; when the photos fill their rows (4 a row on a phone, 5 in a
  // dialog) it would start a row of its own, so it becomes a text button beside the count line instead.
  const canAddMore = canEdit && !single && items.length < max
  const moreInline = canAddMore && items.length % (desktop ? 5 : 4) === 0
  // Held, not disabled: the button stays in the tab order and is read with the reason.
  const held = blocked ? { 'aria-disabled': true as const, 'aria-describedby': blockedId } : {}

  return (
    <div ref={root} className={['ss-photos', p.className].filter(Boolean).join(' ')} data-form={desktop ? 'dialog' : 'sheet'} data-phase={phase}
      onKeyDown={keys} onDragEnter={dragOn} onDragOver={dragOn} onDragLeave={dragOff} onDrop={drop}>
      <input ref={fileInput} className="ss-photos-input" type="file" accept={accept} capture={p.capture} multiple={!single} tabIndex={-1} aria-hidden="true" onChange={pickFrom} />

      {drag != null && (
        <div className="ss-photos-drop">
          <PhotoIcon />
          <b>{w.drop(drag)}</b>
          <span>{w.dropUnder(max)}</span>
        </div>
      )}

      {phase === 'empty' ? (
        <>
          <button type="button" className="ss-photos-add" onClick={open}><PhotoIcon /><span>{w.add}</span></button>
          <p className="ss-photos-hint">{w.hint(max)}</p>
          {noteText && <p className="ss-photos-line" data-tone="destructive" aria-live="polite">{noteText}</p>}
        </>
      ) : (
        <>
          <ul className="ss-photos-grid" aria-label={w.grid} data-single={single ? '' : undefined}>
            {items.map((it, i) => (
              <li key={it.id} className="ss-photos-thumb" data-status={it.status}>
                {isVideo(it.file)
                  ? <VideoTile file={it.file} label={w.video(i + 1)} poster={posters[it.id]} />
                  : <img src={it.url || undefined} alt={w.photo(i + 1)} />}
                {canEdit && !single && (
                  <button type="button" className="ss-photos-remove" aria-label={w.remove(i + 1)} onClick={() => remove(i)}>
                    <span className="ss-photos-x"><Cross /></span>
                  </button>
                )}
                {it.status !== 'ready' && (
                  <span className="ss-photos-strip" data-status={it.status} title={it.status === 'failed' ? it.reason : undefined}>
                    <span className="ss-photos-sr">{w.photo(i + 1)}, </span>
                    {it.status === 'sent' && <Tick />}
                    {it.status === 'failed' && <Alert />}
                    <span>{it.status === 'sending' ? w.sending : it.status === 'sent' ? w.sent : w.notSent}</span>
                    {it.status === 'sending' && <span className="ss-photos-progress" aria-hidden="true"><span style={{ width: `${Math.round(it.progress * 100)}%` }} /></span>}
                  </span>
                )}
              </li>
            ))}
            {canAddMore && !moreInline && (
              <li><button type="button" className="ss-photos-more" onClick={open}><Plus /><span>{w.more}</span></button></li>
            )}
          </ul>
          {canEdit && single && <button type="button" className="ss-photos-retake" onClick={open}>{w.retake}</button>}

          {withCaption && (
            <div className="ss-photos-caption">
              <VoiceField {...voice} label={w.captionLabel} value={caption} onChange={setCaption} placeholder={w.caption} multiline rows={1} disabled={!canEdit} />
            </div>
          )}

          {p.fields != null && <div className="ss-photos-fields">{p.fields}</div>}

          {/* The action row sticks to the foot of the scroll area (0.6.1): the line, the reason, the buttons. */}
          <div className="ss-photos-actions">
            <div className="ss-photos-status">
              <div className="ss-photos-line" aria-live="polite" data-tone={phase === 'failed' || (phase === 'ready' && noteText) ? 'destructive' : undefined}>
                {phase === 'sending' ? w.keepOpen
                  : phase === 'sent' ? w.allSent(items.length)
                  : phase === 'failed' ? <span role="alert">{w.failed(failed.length)}{reasons.length ? ` ${reasons.join(' ')}` : ''}</span>
                  : noteText ?? w.count(items.length)}
              </div>
              {moreInline && <button type="button" className="ss-photos-more" data-form="inline" onClick={open}><Plus /><span>{w.more}</span></button>}
            </div>
            {blocked && (phase === 'ready' || phase === 'failed') && <p className="ss-photos-blocked" id={blockedId}>{blocked}</p>}
            <div className="ss-photos-buttons">
              {phase === 'ready' && <>
                <button type="button" className="ss-photos-button" data-look="quiet" onClick={() => p.onCancel?.()}>{w.cancel}</button>
                <button type="button" className="ss-photos-button" data-look="primary" {...held} onClick={() => { if (!blocked) void run(items.map((it) => it.id)) }}>{w.send(verb, items.length)}</button>
              </>}
              {phase === 'sending' && <button type="button" className="ss-photos-button" data-look="primary" disabled>{w.progress(sentCount, items.length)}</button>}
              {phase === 'failed' && <>
                <button type="button" className="ss-photos-button" data-look="quiet" onClick={() => p.onDone?.()}>{w.done}</button>
                <button type="button" className="ss-photos-button" data-look="primary" {...held} onClick={() => { if (!blocked) void run(failed.map((it) => it.id)) }}>{w.retry(failed.length)}</button>
              </>}
              {phase === 'sent' && <button type="button" className="ss-photos-button" data-look="primary" onClick={() => p.onDone?.()}>{w.done}</button>}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
