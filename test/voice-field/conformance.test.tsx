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
