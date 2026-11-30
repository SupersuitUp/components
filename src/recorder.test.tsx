// The mic shows a take's whole life on the button itself, and says everything else in a toast.
// Ported from Supertools' golden Recorder tests (helm-template, 2026-11-30), with the rules it keeps.
import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { memoryStore } from './store.js'
import { clearVoiceToasts, VoiceToasts } from './toast.js'
import { pressVoice, Recorder, type StartTake } from './recorder.js'
import { micError, NO_SPEECH_MS, releaseIsTap, silenceWatch, TAP_MS } from './rules.js'

beforeEach(() => clearVoiceToasts())
afterEach(() => { clearVoiceToasts(); vi.useRealTimers() })

/** A take whose input level the test sets, and whose stop hands back a real-sized blob. */
function fakeTake(level: () => number) {
  let resolveStart!: () => void
  const opened = new Promise<void>((r) => { resolveStart = r })
  const start: StartTake = async (_s, key) => {
    await opened
    const started = Date.now()
    return { started, level, stop: async () => ({ key, blob: new Blob(['audio'], { type: 'audio/mp4' }), ms: Date.now() - started }), cancel: async () => {} }
  }
  return { start, open: () => act(async () => { resolveStart() }) }
}

function mount(level: () => number) {
  vi.useFakeTimers({ toFake: ['setTimeout', 'setInterval', 'Date'] })
  const takes: unknown[] = []
  const t = fakeTake(level)
  const r = render(<><Recorder store={memoryStore()} questionId="q" takeKey={() => 'k1'} onTake={(x) => takes.push(x)} startTake={t.start} label="Say it" /><VoiceToasts /></>)
  const btn = r.container.querySelector('[data-voice-control]') as HTMLElement
  return { ...r, btn, takes, open: t.open }
}

it('the no-speech toast fires on a silent input after about three seconds, once', async () => {
  const { btn, open } = mount(() => 0.0005)
  fireEvent.pointerDown(btn); fireEvent.pointerUp(btn)
  expect(btn.dataset.recState).toBe('opening')
  await open()
  expect(btn.dataset.recState).toBe('recording')
  act(() => { vi.advanceTimersByTime(NO_SPEECH_MS - 500) })
  expect(screen.queryByText(/No speech heard yet/)).toBeNull()
  act(() => { vi.advanceTimersByTime(1000) })
  expect(screen.getAllByText(/No speech heard yet/)).toHaveLength(1)
})

it('recording is aria-pressed, shows the time as a badge ON the button, and nothing beside it', async () => {
  const { btn, open, container, takes } = mount(() => 0.05)
  expect(btn.getAttribute('aria-pressed')).toBe('false')
  fireEvent.pointerDown(btn); fireEvent.pointerUp(btn)
  await open()
  expect(btn.getAttribute('aria-pressed')).toBe('true')
  act(() => { vi.advanceTimersByTime(2100) })
  expect(btn.querySelector('[data-rec-clock]')?.textContent).toBe('0:02')
  expect(btn.getAttribute('aria-label')).toMatch(/Recording, 0:02. Tap to stop/)
  const outside = [...container.childNodes].filter((n) => n !== btn && !(n as Element).matches?.('[data-vf-toasts]'))
  expect(outside.map((n) => n.textContent).join('')).toBe('')
  await act(async () => { fireEvent.pointerDown(btn) })
  expect(takes).toHaveLength(1)
  expect(btn.dataset.recState).toBe('idle')
  expect(btn.getAttribute('aria-pressed')).toBe('false')
})

it('a blocked microphone says where to turn it on, in a toast, in the app\'s own words when given', async () => {
  const start: StartTake = async () => { throw Object.assign(new Error('no'), { name: 'NotAllowedError' }) }
  const { container } = render(<><Recorder store={memoryStore()} questionId="q" takeKey={() => 'k'} onTake={() => {}} startTake={start} words={{ micBlocked: () => 'Mic off in Settings' }} /><VoiceToasts /></>)
  const btn = container.querySelector('[data-voice-control]') as HTMLElement
  await act(async () => { fireEvent.pointerDown(btn) })
  expect(screen.getByText('Mic off in Settings')).toBeInTheDocument()
  expect(btn.dataset.recState).toBe('idle')
  expect(micError({ name: 'NotFoundError' })).toMatch(/No microphone/)
})

it('an app with its own toasts gets every message through its own function', async () => {
  const said: string[] = []
  const start: StartTake = async () => { throw Object.assign(new Error('no'), { name: 'NotReadableError' }) }
  const { container } = render(<Recorder store={memoryStore()} questionId="q" takeKey={() => 'k'} onTake={() => {}} startTake={start} toast={(t) => said.push(t.text)} />)
  await act(async () => { fireEvent.pointerDown(container.querySelector('[data-voice-control]')!) })
  expect(said).toEqual(['The microphone is busy in another app. Close it and try again'])
})

it("busy and done are the field's to say, and the button shows them", () => {
  const store = memoryStore()
  const { container, rerender } = render(<Recorder store={store} questionId="q" takeKey={() => 'k'} onTake={() => {}} busy />)
  const btn = () => container.querySelector('[data-voice-control]') as HTMLButtonElement
  expect(btn().dataset.recState).toBe('busy')
  expect(btn().disabled).toBe(true)
  rerender(<Recorder store={store} questionId="q" takeKey={() => 'k'} onTake={() => {}} done />)
  expect(btn().dataset.recState).toBe('done')
})

it('silenceWatch: quiet for the whole window fires once; one loud moment restarts the window', () => {
  const w = silenceWatch(0, 3000, 0.01)
  expect(w(0, 1000)).toBe(false)
  expect(w(0.2, 2000)).toBe(false)
  expect(w(0, 4900)).toBe(false)
  expect(w(0, 5100)).toBe(true)
  expect(w(0, 9000)).toBe(false)
})

// THE IPHONE RULE: tap or hold is decided by how long the TAKE has run, never by how long since the press.
it('releaseIsTap: still opening, or only just recording, is a tap; past TAP_MS of recording is a hold', () => {
  expect(releaseIsTap(null, 5000)).toBe(true)
  expect(releaseIsTap(undefined, 5000)).toBe(true)
  expect(releaseIsTap(1000, 1000 + TAP_MS - 1)).toBe(true)
  expect(releaseIsTap(1000, 1000 + TAP_MS)).toBe(false)
})

it('a tap whose finger lifts while the microphone is still opening starts a take that keeps going', async () => {
  const { btn, open, takes } = mount(() => 0.05)
  fireEvent.pointerDown(btn)
  act(() => { vi.advanceTimersByTime(500) })
  fireEvent.pointerUp(btn)
  await open()
  act(() => { vi.advanceTimersByTime(2000) })
  expect(btn.dataset.recState).toBe('recording')
  await act(async () => { fireEvent.pointerDown(btn) })
  expect(takes).toHaveLength(1)
})

it('a touch the phone cancels never stops the take: it keeps going until the next tap', async () => {
  const { btn, open, takes } = mount(() => 0.05)
  fireEvent.pointerDown(btn)
  act(() => { vi.advanceTimersByTime(500) })
  fireEvent.pointerCancel(btn)
  await open()
  act(() => { vi.advanceTimersByTime(3000) })
  fireEvent.pointerCancel(btn)
  expect(btn.dataset.recState).toBe('recording')
  await act(async () => { fireEvent.pointerDown(btn) })
  expect(takes).toHaveLength(1)
})

it('holding while talking and letting go keeps the take', async () => {
  const { btn, open, takes } = mount(() => 0.05)
  fireEvent.pointerDown(btn)
  await open()
  act(() => { vi.advanceTimersByTime(1500) })
  await act(async () => { fireEvent.pointerUp(btn) })
  expect(takes).toHaveLength(1)
  expect(btn.dataset.recState).toBe('idle')
})

it('a take shorter than the minimum is thrown away with a toast, and its blob deleted', async () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'setInterval', 'Date'] })
  const store = memoryStore()
  await store.put('blobs', 'k1', new Blob(['x']))
  const t = fakeTake(() => 0.05)
  const takes: unknown[] = []
  const { container } = render(<><Recorder store={store} questionId="q" takeKey={() => 'k1'} onTake={(x) => takes.push(x)} startTake={t.start} /><VoiceToasts /></>)
  const btn = container.querySelector('[data-voice-control]') as HTMLElement
  fireEvent.pointerDown(btn); fireEvent.pointerUp(btn)
  await t.open()
  act(() => { vi.advanceTimersByTime(200) })
  await act(async () => { fireEvent.pointerDown(btn) })
  expect(takes).toHaveLength(0)
  expect(screen.getByText(/Too short to keep/)).toBeInTheDocument()
  expect(await store.get('blobs', 'k1')).toBeUndefined()
})

it('the microphone is asked for inside the press itself, before anything is awaited', () => {
  let asked = 0
  const start: StartTake = () => { asked++; return new Promise(() => {}) }
  const { container } = render(<Recorder store={memoryStore()} questionId="q" takeKey={() => 'k'} onTake={() => {}} startTake={start} />)
  fireEvent.pointerDown(container.querySelector('[data-voice-control]')!)
  expect(asked).toBe(1)
})

it('a voice key toggles the take as a tap does, and cancel keeps nothing; the event name is the app\'s to choose', async () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'setInterval', 'Date'] })
  const t = fakeTake(() => 0.05)
  const takes: unknown[] = []
  const { container } = render(<Recorder store={memoryStore()} questionId="q" takeKey={() => 'k'} onTake={(x) => takes.push(x)} startTake={t.start} keyEvent="app:voice" />)
  const btn = container.querySelector('[data-voice-control]') as HTMLElement
  act(() => { pressVoice(btn, 'toggle') })
  expect(btn.dataset.recState).toBe('idle')
  act(() => { pressVoice(btn, 'toggle', 'app:voice') })
  expect(btn.dataset.recState).toBe('opening')
  await t.open()
  act(() => { vi.advanceTimersByTime(2000) })
  await act(async () => { pressVoice(btn, 'toggle', 'app:voice') })
  expect(takes).toHaveLength(1)
  await act(async () => { pressVoice(btn, 'toggle', 'app:voice') })
  expect(btn.dataset.recState).toBe('recording')
  await act(async () => { pressVoice(btn, 'cancel', 'app:voice') })
  expect(btn.dataset.recState).toBe('idle')
  expect(takes).toHaveLength(1)
})

it('classNames let an app draw each state with its own CSS', () => {
  const { container } = render(<Recorder store={memoryStore()} questionId="q" takeKey={() => 'k'} onTake={() => {}} size="inline" busy
    classNames={{ button: (l) => `mine-${l.shown}` }} />)
  const btn = container.querySelector('[data-voice-control]') as HTMLElement
  expect(btn.className.split(' ')).toEqual(['vf-mic', 'mine-busy'])
})

it('the inline mic draws a ring while it waits, or a trace round itself when asked', () => {
  const ring = render(<Recorder store={memoryStore()} questionId="q" takeKey={() => 'k'} onTake={() => {}} size="inline" busy />)
  expect(ring.container.querySelector('.vf-spin')).not.toBeNull()
  expect(ring.container.querySelector('[data-box-trace]')).toBeNull()
  ring.unmount()
  const trace = render(<Recorder store={memoryStore()} questionId="q" takeKey={() => 'k'} onTake={() => {}} size="inline" busy inlineWait="trace" />)
  expect(trace.container.querySelector('[data-box-trace]')?.getAttribute('data-tone')).toBe('on')
  expect(trace.container.querySelector('.vf-spin')).toBeNull()
})
