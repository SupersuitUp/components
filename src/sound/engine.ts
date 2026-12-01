// The sound engine: one module that plays the nine interface sounds and their haptics, for every app.
//
// The haptics and the audio unlock are Supertools' feel.ts (helm2/src/lib/feel.ts, the operator, 2026-11-19),
// ported without a behaviour change and generalised from three moments to the nine names:
//   - Android (Chrome): navigator.vibrate with short patterns, only once the person has touched the page.
//   - iPhone (Safari 18+): no vibrate. Toggling a hidden <input type="checkbox" switch> through its label makes the
//     Taptic Engine tick, and only inside the person's own tap, so a haptic outside a gesture is skipped, never faked.
//   - A computer (no coarse pointer): no haptics. Haptics are off under prefers-reduced-motion.
// The sounds are made in code (synth.ts) from the brand's recipe, once per name per recipe, into an AudioBuffer.
// The audio context is made just after the first tap (made inside it, it held a Chromium tap back ~116 ms,
// 2026-11-21); a tap that plays a sound at once still makes it inside itself, which the browser requires.
// The page's audio session (navigator.audioSession) is never set here (supersuit-dev#3900: a type set once holds
// for the whole page and silenced videos and the microphone on iPhone).
//
// Three settings, kept on this device as `supersuit:sound:<key>` = 'on' | 'off' (design call `sound-default`,
// 2026-12-01): `sounds` (on) silences every sound; `pressSounds` (off) adds the press sounds (tap, toggles,
// sheet-open) to the moment sounds; `haptics` (on) is its own row.
// A sound that fails to make or play is silent and logs once: a sound is never worth an error on screen.
import { makeSound, MAISON_SOUNDS, PRESS_SOUNDS, type SoundName, type SoundRecipe } from './synth.js'

export type SoundSetting = 'sounds' | 'pressSounds' | 'haptics'
export const SETTING_DEFAULTS: Record<SoundSetting, boolean> = { sounds: true, pressSounds: false, haptics: true }
export const settingKey = (key: SoundSetting) => `supersuit:sound:${key}`

/** The primary faces Supertools draws as buttons ("BUTTONS LOOK LIKE BUTTONS"), and a card's recommended answer:
 *  feel.ts's PRIMARY, kept until the raw-control baseline reaches zero. A switch, a radio, a tab or a pressed chip
 *  is a choice, not a button. `data-feel="tap"` opts any other control in. */
export const PRIMARY = [
  ':is([data-slot="button"][data-variant="default"], button[class~="bg-primary"], a[class~="bg-primary"]):not([role="switch"], [role="radio"], [role="tab"], [aria-pressed], [aria-checked])',
  'button.nx-ans.rec',
  '[data-feel="tap"]',
].join(', ')

/** Android patterns, in milliseconds (vibrate, pause, vibrate ...). */
export const PATTERNS: Record<SoundName, number[]> = {
  tap: [10], 'toggle-on': [10], 'toggle-off': [10], 'record-start': [10], 'record-stop': [10], send: [10], 'sheet-open': [10],
  success: [12, 70, 18], error: [30, 60, 30, 60, 30],
}
/** iPhone ticks: one for a tap, two for success, three for an error, one for the rest. */
export const TICKS: Record<SoundName, number> = {
  tap: 1, 'toggle-on': 1, 'toggle-off': 1, 'record-start': 1, 'record-stop': 1, send: 1, 'sheet-open': 1,
  success: 2, error: 3,
}
/** The gap between iPhone ticks. A later tick goes only while the browser still counts the tap as active. */
export const TICK_GAP_MS = 90

interface UserActivation { isActive: boolean; hasBeenActive: boolean }
type Nav = { vibrate?: (p: number | number[]) => boolean; userActivation?: UserActivation }
type Ctx = Pick<AudioContext, 'state' | 'currentTime' | 'destination' | 'resume' | 'createBuffer' | 'createBufferSource'> & { sampleRate?: number }

export interface SoundEnv {
  win: (Pick<Window, 'matchMedia' | 'setTimeout'> & Partial<Pick<Window, 'requestAnimationFrame'>> & { AudioContext?: new () => Ctx; webkitAudioContext?: new () => Ctx }) | null
  doc: Document | null
  nav: Nav | null
  storage: Pick<Storage, 'getItem' | 'setItem'> | null
  now(): number
}

export interface InstallOptions {
  /** Which elements make a tap (sound and haptic). Default: PRIMARY. */
  selectors?: { tap?: string }
  /** The brand's sound recipe. Default: Maison. */
  recipe?: SoundRecipe
}

const globalEnv = (): SoundEnv => ({
  win: typeof window === 'undefined' ? null : (window as unknown as SoundEnv['win']),
  doc: typeof document === 'undefined' ? null : document,
  nav: typeof navigator === 'undefined' ? null : (navigator as unknown as Nav),
  storage: (() => { try { return typeof localStorage === 'undefined' ? null : localStorage } catch { return null } })(),
  now: () => (typeof performance === 'undefined' ? Date.now() : performance.now()),
})

const isPress = (name: SoundName) => (PRESS_SOUNDS as readonly SoundName[]).includes(name)

export function makeSoundEngine(envOf: () => SoundEnv = globalEnv) {
  let ctx: Ctx | null = null
  let recipe: SoundRecipe = MAISON_SOUNDS
  let tapSelector = PRIMARY
  const buffers = new Map<string, AudioBuffer>()
  let warned = false
  /** True while one of the person's own events is being dispatched (set in capture, cleared after). */
  let tapping = false
  let tappedOnce = false
  let lastStrongAt = -Infinity
  let label: HTMLLabelElement | null = null
  let unlockQueued = false

  function setting(key: SoundSetting): boolean {
    try {
      const v = envOf().storage?.getItem(settingKey(key))
      return v === 'on' ? true : v === 'off' ? false : SETTING_DEFAULTS[key]
    } catch { return SETTING_DEFAULTS[key] }
  }
  function setSetting(key: SoundSetting, on: boolean) {
    try { envOf().storage?.setItem(settingKey(key), on ? 'on' : 'off') } catch { /* private window: this visit only */ }
  }
  const media = (q: string) => { try { return !!envOf().win?.matchMedia?.(q).matches } catch { return false } }
  const inGesture = () => tapping || envOf().nav?.userActivation?.isActive === true
  const warnOnce = (err: unknown) => {
    if (warned) return
    warned = true
    try { console.warn('[supersuit sound] a sound could not play; sounds stay silent', err) } catch { /* no console */ }
  }

  /** What this device can do. A computer has no haptics; a phone has vibrate (Android) or the switch tick (iPhone 18+). */
  function haptics(): 'vibrate' | 'switch' | null {
    const { nav, doc } = envOf()
    if (!nav || !doc || !media('(pointer: coarse)') || media('(prefers-reduced-motion: reduce)')) return null
    if (typeof nav.vibrate === 'function') return 'vibrate'
    if ('switch' in doc.createElement('input')) return 'switch'
    return null
  }

  /** One tick of the Taptic Engine: the hidden switch, toggled through its label, inside the tap. */
  function tick() {
    const { doc } = envOf()
    if (!doc) return
    if (!label || !label.isConnected) {
      label = doc.createElement('label')
      label.setAttribute('aria-hidden', 'true')
      label.dataset.feel = 'haptic'
      label.style.cssText = 'position:fixed;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);opacity:0;pointer-events:none;left:-9999px'
      const input = doc.createElement('input')
      input.type = 'checkbox'
      input.setAttribute('switch', '')
      input.tabIndex = -1
      label.appendChild(input)
      doc.body.appendChild(label)
    }
    label.click()
  }

  /** The haptic for one name, where this device has one and the haptics row is on. */
  function haptic(name: SoundName) {
    if (!setting('haptics')) return
    if (!isPress(name)) lastStrongAt = envOf().now()
    const kind = haptics()
    if (!kind) return
    const { nav, win } = envOf()
    if (kind === 'vibrate') {
      // Chrome refuses vibrate before the first tap, and logs it: wait until the person has touched the page.
      if (!(nav?.userActivation?.hasBeenActive ?? tappedOnce)) return
      try { nav!.vibrate!(PATTERNS[name]) } catch { /* no vibration here */ }
      return
    }
    // iPhone: only inside the person's own tap. A later tick runs only while the browser still counts the tap as active.
    if (!inGesture()) return
    tick()
    for (let i = 1; i < TICKS[name]; i++) win?.setTimeout(() => { if (envOf().nav?.userActivation?.isActive) tick() }, TICK_GAP_MS * i)
  }

  /** Make the audio context (a browser only lets sound start from a tap), with one silent sample to wake it. */
  function unlock() {
    if (!setting('sounds')) return
    const { win } = envOf()
    if (!win) return
    if (!ctx) {
      const AC = win.AudioContext ?? win.webkitAudioContext
      if (!AC) return
      try { ctx = new AC() } catch { return }
      try {
        const src = ctx.createBufferSource()
        src.buffer = ctx.createBuffer(1, 1, 22050)
        src.connect(ctx.destination)
        src.start(0)
      } catch { /* a context that cannot play yet resumes below */ }
    }
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
  }

  /** The unlock a tap asks for, made just after the tap's frame instead of inside it (see the header). */
  function unlockSoon() {
    if (ctx) { unlock(); return }
    if (unlockQueued || !setting('sounds')) return
    const { win } = envOf()
    if (!win) return
    unlockQueued = true
    const go = () => { unlockQueued = false; unlock() }
    if (win.requestAnimationFrame) win.requestAnimationFrame(() => { win.setTimeout(go, 0) })
    else win.setTimeout(go, 0)
  }

  function bufferFor(c: Ctx, name: SoundName): AudioBuffer {
    const rate = c.sampleRate ?? 48000
    const key = `${JSON.stringify(recipe)}|${rate}|${name}`
    let buf = buffers.get(key)
    if (!buf) {
      const samples = makeSound(recipe, name, rate)
      buf = c.createBuffer(1, samples.length, rate)
      buf.copyToChannel(samples, 0)
      buffers.set(key, buf)
    }
    return buf
  }

  /** Play one sound: silent with sounds off, and a press sound silent with press sounds off. */
  function play(name: SoundName) {
    if (!setting('sounds')) return
    if (isPress(name) && !setting('pressSounds')) return
    if (!isPress(name)) lastStrongAt = envOf().now()
    if (!ctx && inGesture()) unlock() // a sound in the page's first tap: the browser only lets it start inside the tap
    if (!ctx) return
    try {
      if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
      const src = ctx.createBufferSource()
      src.buffer = bufferFor(ctx, name)
      src.connect(ctx.destination)
      src.start()
    } catch (err) { warnOnce(err) }
  }

  /** Which sound a press makes, read from the element it landed in: `data-sound`, else the part's `data-slot`,
   *  else the tap selector (feel.ts's primary faces). A toggle names the state it is leaving. */
  function soundFor(target: Element, opts: { tap?: string } = {}): SoundName | null {
    const named = target.closest<HTMLElement>('[data-sound]')
    if (named) return (named.dataset.sound as SoundName) || null
    const slot = target.closest<HTMLElement>('[data-slot]')
    switch (slot?.dataset.slot) {
      case 'switch':
      case 'checkbox':
        return slot.getAttribute('data-state') === 'checked' ? 'toggle-off' : 'toggle-on'
      case 'radio-group-item':
        return 'toggle-on'
      case 'button':
      case 'tabs-trigger':
      case 'select-item':
      case 'dropdown-menu-item':
        return 'tap'
    }
    return target.closest(opts.tap ?? tapSelector) ? 'tap' : null
  }

  /** The press sounds, the tap haptic and the audio unlock, from one set of listeners on the document. Returns its removal. */
  function install(doc: Document | null = envOf().doc, opts: InstallOptions = {}): () => void {
    if (opts.recipe) recipe = opts.recipe
    if (opts.selectors?.tap) tapSelector = opts.selectors.tap
    if (!doc) return () => {}
    const tap = tapSelector
    let pending: SoundName | null = null
    // The hidden switch's own click (tick) is not the person's tap: it neither marks nor feels anything.
    const ours = (e: Event) => !!(e.target as Element | null)?.closest?.('[data-feel="haptic"]')
    // A handler that stops the event leaves no bubble to clear the mark, so it also clears once the event is done.
    const mark = (e: Event) => { if (ours(e)) return; tapping = true; tappedOnce = true; unlockSoon(); envOf().win?.setTimeout(() => { tapping = false }, 0) }
    const end = () => { tapping = false }
    // Capture: name the sound before any handler runs, so a toggle is read in the state it is leaving.
    const onClickCapture = (e: Event) => {
      mark(e)
      if (ours(e)) return
      const t = e.target as Element | null
      pending = t?.closest ? soundFor(t, { tap }) : null
    }
    const onClick = (e: Event) => {
      if (ours(e)) return
      tapping = true
      tappedOnce = true
      const name = pending
      pending = null
      try {
        // A moment felt in this same tap (a handler ran first) is the stronger feel; no light press on top.
        if (envOf().now() - lastStrongAt <= 300) return
        const el = (e.target as Element | null)?.closest?.(tap)
        if (el) haptic('tap')
        if (name) play(name)
      } finally { tapping = false }
    }
    const types = ['pointerdown', 'touchend', 'keydown'] as const
    for (const t of types) { doc.addEventListener(t, mark, true); doc.addEventListener(t, end, false) }
    doc.addEventListener('click', onClickCapture, true)
    doc.addEventListener('click', onClick, false)
    return () => {
      for (const t of types) { doc.removeEventListener(t, mark, true); doc.removeEventListener(t, end, false) }
      doc.removeEventListener('click', onClickCapture, true)
      doc.removeEventListener('click', onClick, false)
    }
  }

  return {
    play, setting, setSetting, soundFor, install, haptic, haptics, unlock,
    /** for tests */
    reset() { ctx = null; recipe = MAISON_SOUNDS; tapSelector = PRIMARY; buffers.clear(); warned = false; unlockQueued = false; tapping = false; tappedOnce = false; lastStrongAt = -Infinity; label?.remove(); label = null },
  }
}

export type SoundEngine = ReturnType<typeof makeSoundEngine>
