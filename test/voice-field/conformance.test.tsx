// THE FIVE APPROVED STATES (mockup approved 2026-11-30), each rendered in both shipped themes, each checked for
// what the mockup draws: everything inside the one box, a 44 px mic and Send, a red stop square with a level ring,
// the timer inside the box, a read-only box saying "Writing down what you said" over a thin progress line, and a
// saved row with play, waveform, duration and remove over "Will send when you're back online".
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { useState } from 'react'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { fieldTakesKey, memoryStore, type StartTake, VoiceField } from '../../src/voice-field/index.js'

const css = readFileSync(resolve(__dirname, '../../src/voice-field/styles.css'), 'utf8')
afterEach(() => vi.useRealTimers())

function Field(p: Partial<Parameters<typeof VoiceField>[0]> & { initial?: string }) {
  const [v, setV] = useState(p.initial ?? '')
  return <VoiceField store={memoryStore()} id="note" label="Why it matters" placeholder="Why it matters (optional)" multiline value={v} onChange={setV}
    toast={() => {}} persist={false} {...p} />
}
const openTake = () => {
  let resolveStart!: () => void
  const opened = new Promise<void>((r) => { resolveStart = r })
  const start: StartTake = async (_s, key) => { await opened; const started = Date.now(); return { started, level: () => 0.05, stop: async () => ({ key, blob: new Blob(['a']), ms: Date.now() - started }), cancel: async () => {} } }
  return { start, open: () => act(async () => { resolveStart() }) }
}
const boxOf = (c: HTMLElement) => c.querySelector('[data-voice-field]') as HTMLElement
const mic = (c: HTMLElement) => c.querySelector('[data-voice-control]') as HTMLButtonElement

describe.each(['vf-theme-dawn', 'vf-theme-night'])('%s', (theme) => {
  it('1. empty: a quiet mic waits inside the box', () => {
    const { container } = render(<div className={theme}><Field /></div>)
    const box = boxOf(container)
    expect(box.contains(mic(container))).toBe(true)
    expect(mic(container).dataset.recState).toBe('idle')
    expect(mic(container).dataset.size).toBe('inline')
    expect(mic(container).getAttribute('aria-pressed')).toBe('false')
    expect(screen.getByPlaceholderText('Why it matters (optional)')).toBeInTheDocument()
    expect(within(box).queryByRole('button', { name: 'Send' })).toBeNull()
  })

  it('2. recording: red with a stop square and a level ring, the time inside the box', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'setInterval', 'Date'] })
    const t = openTake()
    const { container } = render(<div className={theme}><Field startTake={t.start} initial="It shows how one quiet button" /></div>)
    fireEvent.pointerDown(mic(container)); fireEvent.pointerUp(mic(container))
    await t.open()
    act(() => { vi.advanceTimersByTime(8100) })
    const box = boxOf(container)
    expect(box.dataset.state).toBe('recording')
    expect(mic(container).dataset.recState).toBe('recording')
    expect(mic(container).getAttribute('aria-pressed')).toBe('true')
    expect(mic(container).querySelector('.vf-stop')).not.toBeNull()
    expect(mic(container).querySelector('.vf-level')).not.toBeNull()
    // The time is in the box's status, not a badge on the mic.
    expect(mic(container).querySelector('[data-rec-clock]')).toBeNull()
    expect(within(box).getByText('0:08')).toBeInTheDocument()
    expect(within(box).getByText('Tap to stop')).toBeInTheDocument()
  })

  it('3. turning speech into words: read-only, "Writing down what you said", a thin progress line', async () => {
    const { container } = render(<div className={theme}><Field initial="It shows how one quiet button" transcribe={() => new Promise(() => {})}
      Mic={(p) => <button type="button" data-voice-control="" data-rec-state={p.busy ? 'busy' : 'idle'} onClick={() => p.onTake({ key: 'k', blob: new Blob(['a']), ms: 2000 })} />} /></div>)
    await act(async () => { fireEvent.click(mic(container)) })
    const box = boxOf(container)
    expect(box.dataset.state).toBe('busy')
    expect((screen.getByRole('textbox') as HTMLTextAreaElement).readOnly).toBe(true)
    expect(within(box).getByText('Writing down what you said')).toBeInTheDocument()
    expect(box.querySelector('.vf-progress')).not.toBeNull()
    expect(mic(container).dataset.recState).toBe('busy')
  })

  it('4. words filled in: editable, Send inside the box beside the mic', () => {
    const { container } = render(<div className={theme}><Field initial="It shows how one quiet button can replace a whole form." onSend={() => {}} /></div>)
    const box = boxOf(container)
    const send = within(box).getByRole('button', { name: 'Send' })
    expect(send.previousElementSibling).toBe(mic(container))
    expect((screen.getByRole('textbox') as HTMLTextAreaElement).readOnly).toBe(false)
    expect(box.querySelector('.vf-progress')).toBeNull()
  })

  it('5. saved, not sent yet: play, waveform, duration and remove, "Will send when you\'re back online"', async () => {
    const store = memoryStore()
    await store.put('blobs', 'k12', new Blob(['audio']))
    await store.put('kv', fieldTakesKey('note'), [{ key: 'k12', ms: 12_000 }])
    const { container } = render(<div className={theme}><Field store={store} transcribe={async () => { throw new Error('offline') }} /></div>)
    const box = boxOf(container)
    const row = await within(box).findByText('0:12')
    const take = row.closest('[data-saved-take]') as HTMLElement
    expect(within(take).getByRole('button', { name: 'Play recording' })).toBeInTheDocument()
    expect(within(take).getByRole('button', { name: 'Remove recording' })).toBeInTheDocument()
    expect(take.querySelectorAll('.vf-wave span').length).toBe(26)
    expect(await within(box).findByText("Will send when you're back online")).toBeInTheDocument()
    expect(box.contains(mic(container))).toBe(true)
  })
})

// KEEP THE RECORDING (keepAudio, asked for 2026-12-07): the app keeps the audio with the words, so Send hands it
// both, and the take leaves the device only once the app says its upload landed. Default off: a take is deleted
// once it became words, as before.
describe('keepAudio: the words and the recording go to Send together', () => {
  const tapMic = (c: HTMLElement) => act(async () => { fireEvent.click(mic(c)) })
  const giveTake = (key: string, ms: number) => (p: { onTake(r: { key: string; blob: Blob; ms: number }): void; busy?: boolean }) =>
    <button type="button" data-voice-control="" data-rec-state={p.busy ? 'busy' : 'idle'} onClick={() => p.onTake({ key, blob: new Blob(['voice'], { type: 'audio/mp4' }), ms })} />

  it('heard words fill the box, the take stays on the device, and Send gets words, audio, type and length', async () => {
    const store = memoryStore()
    await store.put('blobs', 'k9', new Blob(['voice'], { type: 'audio/mp4' }))
    let landed!: () => void
    const onSend = vi.fn(() => new Promise<void>((r) => { landed = r }))
    const { container } = render(<Field store={store} keepAudio onSend={onSend} transcribe={async () => ({ text: 'file it everywhere' })} Mic={giveTake('k9', 9000)} />)
    await tapMic(container)
    expect((screen.getByRole('textbox') as HTMLTextAreaElement).value).toBe('file it everywhere')
    expect(await store.get('blobs', 'k9')).toBeDefined()
    expect(screen.queryByText("Will send when you're back online")).toBeNull()
    await act(async () => { fireEvent.click(within(boxOf(container)).getByRole('button', { name: 'Send' })) })
    expect(onSend).toHaveBeenCalledTimes(1)
    const sent = (onSend.mock.calls[0] as unknown as [{ text: string; audio: { key: string; blob: Blob; type: string; ms: number }[] }])[0]
    expect(sent.text).toBe('file it everywhere')
    expect(sent.audio).toHaveLength(1)
    expect(sent.audio[0]).toMatchObject({ key: 'k9', type: 'audio/mp4', ms: 9000 })
    expect(sent.audio[0].blob.size).toBeGreaterThan(0)
    // Not deleted until the app says the upload landed.
    expect(await store.get('blobs', 'k9')).toBeDefined()
    await act(async () => { landed() })
    expect(await store.get('blobs', 'k9')).toBeUndefined()
    expect(await store.get('kv', fieldTakesKey('note'))).toBeUndefined()
  })

  it('a send that fails keeps the take on the device and in the box', async () => {
    const store = memoryStore()
    await store.put('blobs', 'k3', new Blob(['voice'], { type: 'audio/webm' }))
    const { container } = render(<Field store={store} keepAudio onSend={async () => { throw new Error('offline') }} Mic={giveTake('k3', 3000)} />)
    await tapMic(container)
    expect(await within(boxOf(container)).findByRole('button', { name: 'Play recording' })).toBeInTheDocument()
    await act(async () => { fireEvent.click(within(boxOf(container)).getByRole('button', { name: 'Send' })) })
    expect(await store.get('blobs', 'k3')).toBeDefined()
    expect(within(boxOf(container)).getByRole('button', { name: 'Play recording' })).toBeInTheDocument()
  })

  it('with no transcriber, a kept take alone can be sent, though the box has no words', async () => {
    const store = memoryStore()
    await store.put('blobs', 'k5', new Blob(['voice'], { type: 'audio/webm' }))
    const onSend = vi.fn(async () => {})
    const { container } = render(<Field store={store} keepAudio sendDisabled onSend={onSend} Mic={giveTake('k5', 5000)} />)
    const send = () => within(boxOf(container)).getByRole('button', { name: 'Send' }) as HTMLButtonElement
    expect(send().disabled).toBe(true)
    await tapMic(container)
    await within(boxOf(container)).findByRole('button', { name: 'Play recording' })
    expect(send().disabled).toBe(false)
    await act(async () => { fireEvent.click(send()) })
    expect(onSend).toHaveBeenCalledWith(expect.objectContaining({ text: '', audio: [expect.objectContaining({ key: 'k5', type: 'audio/webm', ms: 5000 })] }))
    expect(await store.get('blobs', 'k5')).toBeUndefined()
    expect(within(boxOf(container)).queryByRole('button', { name: 'Play recording' })).toBeNull()
  })

  it('a take already written down is never sent to the transcriber again on the next open', async () => {
    const store = memoryStore()
    await store.put('blobs', 'k4', new Blob(['voice'], { type: 'audio/mp4' }))
    await store.put('kv', fieldTakesKey('note'), [{ key: 'k4', ms: 4000, heard: true }])
    const transcribe = vi.fn(async () => ({ text: 'again' }))
    const { container } = render(<Field store={store} keepAudio onSend={async () => {}} transcribe={transcribe} />)
    expect(await within(boxOf(container)).findByRole('button', { name: 'Play recording' })).toBeInTheDocument()
    await act(async () => {})
    expect(transcribe).not.toHaveBeenCalled()
    expect(screen.queryByText("Will send when you're back online")).toBeNull()
  })

  it('off by default: a take that became words leaves the device at once, and Send is called with no audio', async () => {
    const store = memoryStore()
    await store.put('blobs', 'k1', new Blob(['voice']))
    const onSend = vi.fn()
    const { container } = render(<Field store={store} onSend={onSend} transcribe={async () => ({ text: 'hello' })} Mic={giveTake('k1', 1000)} />)
    await tapMic(container)
    expect(await store.get('blobs', 'k1')).toBeUndefined()
    await act(async () => { fireEvent.click(within(boxOf(container)).getByRole('button', { name: 'Send' })) })
    expect(onSend).toHaveBeenCalledTimes(1)
    expect((onSend.mock.calls[0] as unknown[])[0]).toBeUndefined()
  })
})

// The look itself lives in styles.css: 44 px targets, both themes named, every colour a --vf-* variable.
it('the stylesheet ships both themes and the 44 px targets the mockup names', () => {
  expect(css).toMatch(/\.vf-theme-dawn/)
  expect(css).toMatch(/\.vf-theme-night/)
  for (const sel of ['.vf-mic[data-size="inline"]', '.vf-send', '.vf-play', '.vf-remove']) {
    const rule = css.slice(css.indexOf(`${sel} {`), css.indexOf('}', css.indexOf(`${sel} {`)))
    expect(rule, sel).toMatch(/width: 44px; height: 44px/)
  }
  // Night is bronze to press, Dawn is navy.
  expect(css).toMatch(/--vf-filled: #22324A/)
  expect(css).toMatch(/--vf-filled: #A8834F/)
})
