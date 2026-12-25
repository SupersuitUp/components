// The field's rules, ported from Supertools' golden VoiceField tests (helm-template, 2026-11-30), plus the
// rules that came with cutting it loose: no transcriber means every take is kept, and the store is the app's.
import { StrictMode, useState } from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { RecorderProps } from './recorder.js'
import { fieldDraftKey, fieldTakesKey, memoryStore, type VoiceStore } from './store.js'
import { VoiceField } from './voice-field.js'

let take: ((r: { key: string; blob: Blob; ms: number }) => void) | null = null
/** A stand-in mic: the test hands the field a take the way the real mic would. */
const FakeMic = (p: RecorderProps) => { take = p.onTake; return <button type="button" data-voice-control="" aria-label="talk" data-busy={p.busy ? '' : undefined} /> }

it('a voice field is a text field with the voice control inside it, in one container, mic last', () => {
  let v = ''
  const { container } = render(<VoiceField store={memoryStore()} id="f" label="Your answer" value="" onChange={(x) => { v = x }} Mic={FakeMic} status={false} />)
  const box = screen.getByRole('textbox', { name: 'Your answer' }).closest('[data-voice-field]')!
  expect(box).not.toBeNull()
  expect(box.lastElementChild?.matches('[data-voice-control]')).toBe(true)
  expect(container.querySelector('[data-voice-field] [data-voice-control]')).not.toBeNull()
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'hi' } })
  expect(v).toBe('hi')
})

it('tools: an app\'s own small button (a picture) stands inside the box, beside the mic, and nothing is drawn without one', () => {
  const { container, rerender } = render(<VoiceField store={memoryStore()} id="t" label="Your reply" value="" onChange={() => {}} Mic={FakeMic} onSend={() => {}} multiline tools={<button type="button" aria-label="Add a picture" />} />)
  const box = container.querySelector('[data-voice-field]')!
  const tools = screen.getByRole('button', { name: 'Add a picture' }).parentElement!
  expect(tools.className).toBe('vf-tools'); expect(tools.parentElement).toBe(box)
  expect(tools.nextElementSibling!.matches('[data-voice-control]')).toBe(true)
  rerender(<VoiceField store={memoryStore()} id="t" label="Your reply" value="" onChange={() => {}} Mic={FakeMic} onSend={() => {}} multiline />)
  expect(container.querySelector('.vf-tools')).toBeNull()
})

it('the label is visually hidden with no stylesheet, and carries the app\'s own class when given one', () => {
  render(<VoiceField store={memoryStore()} id="l" label="Your note" value="" onChange={() => {}} Mic={FakeMic} labelClassName="sr-only" />)
  const label = screen.getByText('Your note')
  expect(label.tagName).toBe('LABEL')
  expect(label.className.split(' ')).toEqual(['vf-label', 'sr-only'])
  expect(label.style.position).toBe('absolute')
  expect(label.style.width).toBe('1px')
})

it('while a take is being written down the words are held and Send waits; then the heard words are added', async () => {
  let resolve!: (h: { audio: string; text: string }) => void
  const transcribe = () => new Promise<{ audio: string; text: string }>((r) => { resolve = r })
  const store = memoryStore()
  await store.put('blobs', 'k1', new Blob(['x']))
  function Host() {
    const [v, setV] = useState('typed first')
    return <><VoiceField store={store} id="h" label="Say" value={v} onChange={setV} transcribe={transcribe} persist={false} onSend={() => {}} Mic={FakeMic} /><output>{v}</output></>
  }
  const { container } = render(<Host />)
  const box = screen.getByRole('textbox') as HTMLInputElement
  const sendBtn = screen.getByRole('button', { name: 'Send' }) as HTMLButtonElement
  act(() => { take?.({ key: 'k1', blob: new Blob(['x']), ms: 1000 }) })
  expect(box.readOnly).toBe(true)
  expect(box.getAttribute('aria-busy')).toBe('true')
  expect(sendBtn.disabled).toBe(true)
  expect(screen.getByText('Writing down what you said')).toBeInTheDocument()
  fireEvent.change(box, { target: { value: 'typed meanwhile' } })
  expect(container.querySelector('output')?.textContent).toBe('typed first')
  await act(async () => { resolve({ audio: 'a.m4a', text: 'heard' }) })
  expect(container.querySelector('output')?.textContent).toBe('typed first heard')
  expect(box.readOnly).toBe(false)
  expect(sendBtn.disabled).toBe(false)
  // The transcriber has it, so the device's copy goes.
  expect(await store.get('blobs', 'k1')).toBeUndefined()
})

it('tells the screen when a take starts and stops being heard', async () => {
  let resolve!: (h: { text: string }) => void
  const seen: boolean[] = []
  render(<VoiceField store={memoryStore()} id="i" label="Say" value="" onChange={() => {}} transcribe={() => new Promise((r) => { resolve = r })} onHearing={(h) => seen.push(h)} Mic={FakeMic} />)
  act(() => { take?.({ key: 'k2', blob: new Blob(['x']), ms: 1000 }) })
  expect(seen).toEqual([true])
  await act(async () => { resolve({ text: 'heard' }) })
  expect(seen).toEqual([true, false])
})

// NEVER LOSE AN IDEA: a take the transcriber could not take stays on the device, blob and all.
describe('a take that could not be sent', () => {
  it('is kept on the device with its blob when the transcriber is away, and the app is told it is away', async () => {
    const store = memoryStore()
    await store.put('blobs', 'k3', new Blob(['x']))
    const marks: boolean[] = []
    const said: string[] = []
    render(<VoiceField store={store} id="away" label="Say" value="" onChange={() => {}} Mic={FakeMic} persist={false}
      transcribe={async () => { throw new Error('offline') }} reach={{ mark: (u) => marks.push(u), check: async () => false }} toast={(t) => said.push(t.text)} />)
    await act(async () => { take?.({ key: 'k3', blob: new Blob(['x']), ms: 12_000 }) })
    expect(await store.get('kv', fieldTakesKey('away'))).toEqual([{ key: 'k3', ms: 12_000 }])
    expect(await store.get('blobs', 'k3')).toBeInstanceOf(Blob)
    expect(marks).toEqual([false])
    expect(said).toContain("Saved on this phone. It will send when you're back online")
    expect(await screen.findByText("Will send when you're back online")).toBeInTheDocument()
    expect(screen.getByText('0:12')).toBeInTheDocument()
  })

  it('is kept, never deleted, when the transcriber refuses it', async () => {
    const store = memoryStore()
    await store.put('blobs', 'k4', new Blob(['x']))
    render(<VoiceField store={store} id="ref" label="Say" value="" onChange={() => {}} Mic={FakeMic} persist={false} transcribe={async () => ({ refused: 'too long' })} toast={() => {}} />)
    await act(async () => { take?.({ key: 'k4', blob: new Blob(['x']), ms: 1000 }) })
    expect(await store.get('blobs', 'k4')).toBeInstanceOf(Blob)
    expect(await store.get('kv', fieldTakesKey('ref'))).toEqual([{ key: 'k4', ms: 1000 }])
  })

  it('is sent again on the next open, and leaves the device only once it became words', async () => {
    const store = memoryStore()
    await store.put('blobs', 'k5', new Blob(['x']))
    await store.put('kv', fieldTakesKey('again'), [{ key: 'k5', ms: 3000 }])
    const got: string[] = []
    render(<VoiceField store={store} id="again" label="Say" value="" onChange={(v) => got.push(v)} Mic={FakeMic} persist={false} toast={() => {}}
      transcribe={async () => ({ text: 'back again' })} />)
    await vi.waitFor(() => expect(got).toEqual(['back again']))
    await vi.waitFor(async () => expect(await store.get('kv', fieldTakesKey('again'))).toBeUndefined())
    expect(await store.get('blobs', 'k5')).toBeUndefined()
  })

  it('goes to the screen instead when the screen keeps takes itself', async () => {
    const store = memoryStore()
    const kept: unknown[] = []
    render(<VoiceField store={store} id="scr" label="Say" value="" onChange={() => {}} Mic={FakeMic} persist={false} toast={() => {}}
      transcribe={async () => { throw new Error('away') }} onKept={(t) => kept.push(t)} />)
    await act(async () => { take?.({ key: 'k6', blob: new Blob(['x']), ms: 900 }) })
    expect(kept).toEqual([{ key: 'k6', ms: 900 }])
    expect(await store.get('kv', fieldTakesKey('scr'))).toBeUndefined()
  })
})

// A HOSTED PAGE WITH NO COMPUTER BEHIND IT: no transcriber, so every take is simply kept, with play and remove.
it('with no transcriber, a take is kept in the box with play and remove, and remove deletes it', async () => {
  const store = memoryStore()
  await store.put('blobs', 'k7', new Blob(['x']))
  render(<VoiceField store={store} id="hosted" label="Say" value="" onChange={() => {}} Mic={FakeMic} persist={false} />)
  await act(async () => { take?.({ key: 'k7', blob: new Blob(['x']), ms: 4000 }) })
  expect(await screen.findByRole('button', { name: 'Play recording' })).toBeInTheDocument()
  expect(screen.queryByText("Will send when you're back online")).toBeNull()
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Remove recording' })) })
  expect(await store.get('blobs', 'k7')).toBeUndefined()
  expect(await store.get('kv', fieldTakesKey('hosted'))).toBeUndefined()
  expect(screen.queryByRole('button', { name: 'Play recording' })).toBeNull()
})

// React's StrictMode mounts, unmounts and mounts again in development: the field must still draw what it keeps
// (found 2026-12-07 in a Next.js dev build, where a kept take never appeared in the box).
it('under StrictMode, a kept take still shows in the box', async () => {
  const store = memoryStore()
  await store.put('blobs', 'k8', new Blob(['x']))
  render(<StrictMode><VoiceField store={store} id="strict" label="Say" value="" onChange={() => {}} Mic={FakeMic} persist={false} /></StrictMode>)
  await act(async () => { take?.({ key: 'k8', blob: new Blob(['x']), ms: 4000 }) })
  expect(await screen.findByRole('button', { name: 'Play recording' })).toBeInTheDocument()
})

it('every line is the app\'s to replace', async () => {
  let resolve!: (h: { text: string }) => void
  render(<VoiceField store={memoryStore()} id="w" label="Note" value="" onChange={() => {}} Mic={FakeMic} transcribe={() => new Promise((r) => { resolve = r })}
    onSend={() => {}} words={{ writingDown: () => 'Your Mac is writing it down', send: () => 'Post' }} />)
  expect(screen.getByRole('button', { name: 'Post' })).toBeInTheDocument()
  act(() => { take?.({ key: 'k8', blob: new Blob(['x']), ms: 1000 }) })
  expect(screen.getByText('Your Mac is writing it down')).toBeInTheDocument()
  await act(async () => { resolve({ text: '' }) })
})

// THE SAVED DRAFT HOLDS THE PERSON'S UNSENT WORDS, AND NOTHING ELSE.
describe('the saved draft', () => {
  const hide = (state: 'hidden' | 'visible') => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: state })
    document.dispatchEvent(new Event('visibilitychange'))
  }
  afterEach(() => { hide('visible') })
  function Host({ store, id, initial = '' }: { store: VoiceStore; id: string; initial?: string }) {
    const [v, setV] = useState(initial)
    return <VoiceField store={store} id={id} label="Say" value={v} onChange={setV} multiline Mic={FakeMic} toast={() => {}} />
  }

  it('is put back on open, with a toast', async () => {
    const store = memoryStore()
    await store.put('kv', fieldDraftKey('r'), 'an old idea')
    const said: string[] = []
    function H() { const [v, setV] = useState(''); return <VoiceField store={store} id="r" label="Say" value={v} onChange={setV} Mic={FakeMic} toast={(t) => said.push(t.text)} /> }
    render(<H />)
    expect(await screen.findByDisplayValue('an old idea')).toBeInTheDocument()
    expect(said).toEqual(['Restored your unsent note'])
  })

  it('a clear removes the saved draft at once', async () => {
    const store = memoryStore()
    await store.put('kv', fieldDraftKey('c'), 'old words')
    render(<Host store={store} id="c" />)
    const box = await screen.findByDisplayValue('old words')
    await act(async () => { fireEvent.change(box, { target: { value: '' } }) })
    expect(await store.get('kv', fieldDraftKey('c'))).toBeUndefined()
  })

  it('words typed just before the page goes to the background are saved at once', async () => {
    const store = memoryStore()
    render(<Host store={store} id="h" />)
    await act(async () => { await store.get('kv', fieldDraftKey('h')) })
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'an idea' } })
    expect(await store.get('kv', fieldDraftKey('h'))).toBeUndefined()
    await act(async () => { hide('hidden') })
    expect(await store.get('kv', fieldDraftKey('h'))).toBe('an idea')
  })

  it('the words a screen opens the field with are not a draft: an untouched box writes nothing and erases nothing', async () => {
    const store = memoryStore()
    const seen = render(<Host store={store} id="p" initial="Do this step: tidy" />)
    await new Promise((r) => setTimeout(r, 300))
    seen.unmount()
    expect(await store.get('kv', fieldDraftKey('p'))).toBeUndefined()
    await store.put('kv', fieldDraftKey('p'), 'my own words')
    const again = render(<Host store={store} id="p" initial="Do this step: tidy" />)
    await new Promise((r) => setTimeout(r, 300))
    again.unmount()
    expect(await store.get('kv', fieldDraftKey('p'))).toBe('my own words')
  })

  it('an edit to those words is a draft, and an edit taken back is not', async () => {
    const store = memoryStore()
    const seen = render(<Host store={store} id="e" initial="Do this step" />)
    const box = screen.getByRole('textbox')
    fireEvent.change(box, { target: { value: 'Do this step today' } })
    await vi.waitFor(async () => { expect(await store.get('kv', fieldDraftKey('e'))).toBe('Do this step today') }, { timeout: 5000, interval: 20 })
    fireEvent.change(box, { target: { value: 'Do this step' } })
    seen.unmount()
    expect(await store.get('kv', fieldDraftKey('e'))).toBeUndefined()
  })
})
