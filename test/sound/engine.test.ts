// The sound engine (src/sound/engine.ts): the settings, the unlock, the buffers, the listener and the haptics.
// The haptics and the unlock are Supertools' feel.ts (helm2/src/lib/feel.ts, 2026-11-19) ported without a
// behaviour change; its cases are kept here, generalised to the nine names.
import { makeSoundEngine, makeSound, MAISON_SOUNDS, GARDEN_SOUNDS, PATTERNS, TICKS, SOUND_NAMES, type SoundEnv } from '../../src/sound/index.js'

const realCreate = document.createElement.bind(document)

interface Fake {
  vibrate: ReturnType<typeof vi.fn> | undefined
  played: Float32Array[]
  buffersMade: number
  ctxMade: number
  clicks: number
}

function env(o: { coarse?: boolean; reduce?: boolean; vibrate?: boolean; switchInput?: boolean; audio?: boolean; activation?: { isActive: boolean; hasBeenActive: boolean }; startThrows?: boolean } = {}) {
  const f: Fake = { vibrate: o.vibrate ? vi.fn(() => true) : undefined, played: [], buffersMade: 0, ctxMade: 0, clicks: 0 }
  const store = new Map<string, string>()
  class FakeCtx {
    state = 'running'; currentTime = 0; destination = {}; sampleRate = 48000
    constructor() { f.ctxMade++ }
    resume() { return Promise.resolve() }
    createBuffer(_ch: number, length: number) {
      const data = new Float32Array(length)
      if (length > 1) f.buffersMade++
      return { length, copyToChannel(src: Float32Array) { data.set(src) }, data }
    }
    createBufferSource() {
      const s = { buffer: null as null | { data: Float32Array; length: number }, connect() {}, start() { if (o.startThrows && s.buffer && s.buffer.length > 1) throw new Error('no audio'); if (s.buffer && s.buffer.length > 1) f.played.push(s.buffer.data) } }
      return s
    }
  }
  vi.restoreAllMocks()
  vi.spyOn(document, 'createElement').mockImplementation(((tag: string) => {
    const el = realCreate(tag)
    if (tag === 'input' && o.switchInput) Object.defineProperty(el, 'switch', { value: false, writable: true })
    if (tag === 'label') el.addEventListener('click', (ev) => { if (ev.target === el) f.clicks++ })
    return el
  }) as never)
  const e: SoundEnv = {
    win: {
      matchMedia: ((q: string) => ({ matches: q.includes('coarse') ? !!o.coarse : q.includes('reduce') ? !!o.reduce : false })) as never,
      setTimeout: ((fn: () => void, ms: number) => setTimeout(fn, ms)) as never,
      ...(o.audio === false ? {} : { AudioContext: FakeCtx as never }),
    },
    doc: document,
    nav: { ...(f.vibrate ? { vibrate: f.vibrate as never } : {}), ...(o.activation ? { userActivation: o.activation } : {}) },
    storage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => { store.set(k, v) } },
    now: () => performance.now(),
  }
  return { f, e, store }
}

afterEach(() => { vi.restoreAllMocks(); document.body.innerHTML = '' })
const afterTheTap = () => new Promise((r) => setTimeout(r, 5))
const tapPage = async () => { document.body.dispatchEvent(new Event('pointerdown', { bubbles: true })); await afterTheTap() }

describe('settings', () => {
  it('sounds on, press sounds off and haptics on by default; each kept as supersuit:sound:<key>', () => {
    const { e, store } = env()
    const k = makeSoundEngine(() => e)
    expect(k.setting('sounds')).toBe(true)
    expect(k.setting('pressSounds')).toBe(false)
    expect(k.setting('haptics')).toBe(true)
    k.setSetting('sounds', false); k.setSetting('pressSounds', true); k.setSetting('haptics', false)
    expect(store.get('supersuit:sound:sounds')).toBe('off')
    expect(store.get('supersuit:sound:pressSounds')).toBe('on')
    expect(store.get('supersuit:sound:haptics')).toBe('off')
    expect([k.setting('sounds'), k.setting('pressSounds'), k.setting('haptics')]).toEqual([false, true, false])
  })
})

describe('play', () => {
  it('none until a tap unlocks audio; then a moment sound plays the synthesized samples', async () => {
    const { f, e } = env()
    const k = makeSoundEngine(() => e)
    k.play('success')
    expect(f.played).toEqual([])
    const off = k.install(document)
    await tapPage()
    expect(f.ctxMade).toBe(1)
    k.play('success')
    expect(f.played).toHaveLength(1)
    expect(f.played[0]).toEqual(makeSound(MAISON_SOUNDS, 'success', 48000))
    off()
  })

  it('a press sound is silent until "all interface sounds" is on', async () => {
    const { f, e } = env()
    const k = makeSoundEngine(() => e)
    const off = k.install(document)
    await tapPage()
    k.play('tap'); k.play('toggle-on'); k.play('sheet-open')
    expect(f.played).toEqual([])
    k.setSetting('pressSounds', true)
    k.play('tap')
    expect(f.played).toHaveLength(1)
    off()
  })

  it('sounds off silences everything and makes no audio context', async () => {
    const { f, e } = env()
    const k = makeSoundEngine(() => e)
    k.setSetting('sounds', false)
    k.setSetting('pressSounds', true)
    const off = k.install(document)
    await tapPage()
    for (const n of SOUND_NAMES) k.play(n)
    expect(f.ctxMade).toBe(0)
    expect(f.played).toEqual([])
    off()
  })

  it('makes each buffer once per name per recipe', async () => {
    const { f, e } = env()
    const k = makeSoundEngine(() => e)
    const off = k.install(document)
    await tapPage()
    k.play('success'); k.play('success'); k.play('error')
    expect(f.buffersMade).toBe(2)
    expect(f.played).toHaveLength(3)
    off()
    const off2 = k.install(document, { recipe: GARDEN_SOUNDS })
    k.play('success')
    expect(f.buffersMade).toBe(3)
    expect(f.played[3]).toEqual(makeSound(GARDEN_SOUNDS, 'success', 48000))
    off2()
  })

  it('a play that throws stays silent and logs once', async () => {
    const { e } = env({ startThrows: true })
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const k = makeSoundEngine(() => e)
    const off = k.install(document)
    await tapPage()
    expect(() => { k.play('success'); k.play('error'); k.play('send') }).not.toThrow()
    expect(warn).toHaveBeenCalledTimes(1)
    off()
  })

  it('the first tap does not make the audio context inside the tap; it is made just after', async () => {
    const { f, e } = env()
    const k = makeSoundEngine(() => e)
    const off = k.install(document)
    const b = document.body.appendChild(document.createElement('button'))
    let madeDuringTap = -1
    b.addEventListener('click', () => { madeDuringTap = f.ctxMade })
    b.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    b.click()
    expect(madeDuringTap).toBe(0)
    expect(f.ctxMade).toBe(0)
    await afterTheTap()
    expect(f.ctxMade).toBe(1)
    await tapPage()
    expect(f.ctxMade).toBe(1)
    off()
  })

  it('a success in the very first tap makes its audio inside that tap, and plays', async () => {
    const { f, e } = env()
    const k = makeSoundEngine(() => e)
    const off = k.install(document)
    const b = document.body.appendChild(document.createElement('button'))
    b.addEventListener('click', () => k.play('success'))
    b.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    b.click()
    expect(f.ctxMade).toBe(1)
    expect(f.played).toHaveLength(1)
    await afterTheTap()
    expect(f.ctxMade).toBe(1)
    off()
  })

  it('never changes the page audio session, so a video and the microphone keep theirs (supersuit-dev#3900)', async () => {
    const { f, e } = env({ coarse: true })
    const session = { type: 'auto' }
    ;(e.nav as { audioSession?: { type: string } }).audioSession = session
    const k = makeSoundEngine(() => e)
    const off = k.install(document)
    await tapPage()
    k.play('success')
    expect(f.played).toHaveLength(1)
    expect(session.type).toBe('auto')
    off()
  })

  it('with no window at all (the server, a worker) every call is a no-op', () => {
    const k = makeSoundEngine(() => ({ win: null, doc: null, nav: null, storage: null, now: () => 0 }))
    expect(() => { k.play('success'); k.haptic('error'); k.install()(); k.setSetting('sounds', false) }).not.toThrow()
    expect(k.setting('sounds')).toBe(true)
  })
})

describe('soundFor and the listener', () => {
  const el = (html: string) => { document.body.innerHTML = html; return document.body.firstElementChild as HTMLElement }

  it('data-sound wins; otherwise the data-slot decides; a toggle names the state it is leaving', () => {
    const k = makeSoundEngine(() => env().e)
    expect(k.soundFor(el('<button data-slot="button" data-sound="send"><span>x</span></button>').firstElementChild!)).toBe('send')
    expect(k.soundFor(el('<button data-slot="switch" data-state="unchecked"></button>'))).toBe('toggle-on')
    expect(k.soundFor(el('<button data-slot="checkbox" data-state="checked"></button>'))).toBe('toggle-off')
    expect(k.soundFor(el('<button data-slot="radio-group-item"></button>'))).toBe('toggle-on')
    for (const slot of ['button', 'tabs-trigger', 'select-item', 'dropdown-menu-item']) expect(k.soundFor(el(`<div data-slot="${slot}"></div>`)), slot).toBe('tap')
    expect(k.soundFor(el('<div data-slot="card"></div>'))).toBeNull()
    expect(k.soundFor(el('<div></div>'))).toBeNull()
  })

  it('a hand-drawn primary button (feel.ts PRIMARY) is a tap, and a custom tap selector is honoured', () => {
    const k = makeSoundEngine(() => env().e)
    expect(k.soundFor(el('<button class="bg-primary"></button>'))).toBe('tap')
    expect(k.soundFor(el('<button class="nx-ans rec"></button>'))).toBe('tap')
    expect(k.soundFor(el('<button class="go"></button>'))).toBeNull()
    expect(k.soundFor(el('<button class="go"></button>'), { tap: '.go' })).toBe('tap')
  })

  it('the listener plays the press sound named before the handler flips the switch', async () => {
    const { f, e } = env()
    const k = makeSoundEngine(() => e)
    k.setSetting('pressSounds', true)
    const off = k.install(document)
    await tapPage()
    const sw = el('<button data-slot="switch" data-state="unchecked"></button>')
    sw.addEventListener('click', () => sw.setAttribute('data-state', 'checked'))
    sw.click()
    expect(f.played).toHaveLength(1)
    expect(f.played[0]).toEqual(makeSound(MAISON_SOUNDS, 'toggle-on', 48000))
    off()
  })
})

describe('haptics', () => {
  it('a computer (no coarse pointer) has none, even with vibrate defined', () => {
    const { f, e } = env({ coarse: false, vibrate: true, activation: { isActive: true, hasBeenActive: true } })
    makeSoundEngine(() => e).haptic('success')
    expect(f.vibrate).not.toHaveBeenCalled()
  })

  it('Android: each of the nine names vibrates its pattern, once the person has touched the page', () => {
    const { f, e } = env({ coarse: true, vibrate: true, activation: { isActive: false, hasBeenActive: true } })
    const k = makeSoundEngine(() => e)
    for (const n of SOUND_NAMES) k.haptic(n)
    expect(f.vibrate!.mock.calls.map((c) => c[0])).toEqual(SOUND_NAMES.map((n) => PATTERNS[n]))
    expect(PATTERNS.tap).toEqual([10])
    expect(PATTERNS.success).toEqual([12, 70, 18])
    expect(PATTERNS.error).toEqual([30, 60, 30, 60, 30])
  })

  it('Android: nothing before the first touch (Chrome refuses it)', () => {
    const { f, e } = env({ coarse: true, vibrate: true, activation: { isActive: false, hasBeenActive: false } })
    makeSoundEngine(() => e).haptic('tap')
    expect(f.vibrate).not.toHaveBeenCalled()
  })

  it('ticks: one for a tap, two for success, three for an error, one for the rest', () => {
    expect(SOUND_NAMES.map((n) => TICKS[n])).toEqual([1, 1, 1, 1, 1, 1, 2, 3, 1])
  })

  it('iPhone: the hidden switch ticks inside the tap, and never outside a gesture', () => {
    const { f, e } = env({ coarse: true, switchInput: true })
    const k = makeSoundEngine(() => e)
    k.haptic('tap')
    expect(f.clicks).toBe(0)
    const off = k.install(document)
    const b = document.body.appendChild(document.createElement('button'))
    b.addEventListener('click', () => k.haptic('success'))
    b.click()
    expect(f.clicks).toBe(1)
    expect(document.querySelector('label[data-feel="haptic"] input[type="checkbox"][switch]')).not.toBeNull()
    return new Promise<void>((done) => setTimeout(() => { k.haptic('error'); expect(f.clicks).toBe(1); off(); done() }, 5))
  })

  it('iPhone: an error inside a still-active tap ticks three times', async () => {
    const { f, e } = env({ coarse: true, switchInput: true, activation: { isActive: true, hasBeenActive: true } })
    const k = makeSoundEngine(() => e)
    k.haptic('error')
    await new Promise((r) => setTimeout(r, 250))
    expect(f.clicks).toBe(3)
  })

  it('none under reduced motion, none on a phone with neither vibrate nor the switch, none with the haptics row off', () => {
    const a = env({ coarse: true, vibrate: true, reduce: true, activation: { isActive: true, hasBeenActive: true } })
    makeSoundEngine(() => a.e).haptic('tap')
    expect(a.f.vibrate).not.toHaveBeenCalled()
    const b = env({ coarse: true, vibrate: true, activation: { isActive: true, hasBeenActive: true } })
    const kb = makeSoundEngine(() => b.e)
    kb.setSetting('haptics', false)
    kb.haptic('tap')
    expect(b.f.vibrate).not.toHaveBeenCalled()
    const c = env({ coarse: true })
    expect(() => makeSoundEngine(() => c.e).haptic('tap')).not.toThrow()
  })

  it('a tap on a primary button feels light; a plain button feels nothing; a success in the same tap is not doubled', () => {
    const { f, e } = env({ coarse: true, vibrate: true, activation: { isActive: true, hasBeenActive: true } })
    const k = makeSoundEngine(() => e)
    const off = k.install(document)
    const primary = document.body.appendChild(document.createElement('button'))
    primary.dataset.slot = 'button'; primary.dataset.variant = 'default'
    const plain = document.body.appendChild(document.createElement('button'))
    plain.click()
    expect(f.vibrate).not.toHaveBeenCalled()
    primary.click()
    expect(f.vibrate!.mock.calls.map((c) => c[0])).toEqual([PATTERNS.tap])
    const approve = document.body.appendChild(document.createElement('button'))
    approve.className = 'bg-primary'
    approve.addEventListener('click', () => k.haptic('success'))
    approve.click()
    expect(f.vibrate!.mock.calls.map((c) => c[0])).toEqual([PATTERNS.tap, PATTERNS.success])
    off()
  })

  it('a switch is a choice, not a button: no tap haptic', () => {
    const { f, e } = env({ coarse: true, vibrate: true, activation: { isActive: true, hasBeenActive: true } })
    const k = makeSoundEngine(() => e)
    const off = k.install(document)
    const sw = document.body.appendChild(document.createElement('button'))
    sw.className = 'bg-primary'; sw.setAttribute('role', 'switch')
    sw.click()
    expect(f.vibrate).not.toHaveBeenCalled()
    off()
  })
})
