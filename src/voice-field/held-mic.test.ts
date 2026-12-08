// Hands-free takes on a held microphone (SPEC, "Hands-free takes"): a screen opens the microphone once, inside a
// press, and records one take after another on it with no press per take (a live witnessing session).
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { heldMicTake, openMic, MIC_CONSTRAINTS } from './held-mic.js'
import { memoryStore } from './store.js'

class FakeTrack { stopped = false; stop() { this.stopped = true } }
class FakeStream { track = new FakeTrack(); getTracks() { return [this.track] } getAudioTracks() { return [this.track] } }
class FakeRecorder {
  static made: FakeRecorder[] = []
  static isTypeSupported = (t: string) => t === 'audio/webm' || t === 'audio/mp4'
  state: 'inactive' | 'recording' = 'inactive'
  ondataavailable: ((e: { data: Blob }) => void) | null = null
  onstop: ((e: Event) => void) | null = null
  constructor(public stream: FakeStream, public options?: { mimeType?: string }) { FakeRecorder.made.push(this) }
  get mimeType() { return this.options?.mimeType ?? 'audio/webm' }
  start() { this.state = 'recording' }
  /** One second of sound arrives. */
  second(text: string) { this.ondataavailable?.({ data: new Blob([text], { type: 'audio/webm' }) }) }
  stop() { this.state = 'inactive'; this.second('last'); queueMicrotask(() => this.onstop?.(new Event('stop'))) }
}

/** A blob's text; jsdom's Blob has no text(). */
const read = (b: Blob) => new Promise<string>((res) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.readAsText(b) })

beforeEach(() => { FakeRecorder.made = []; vi.stubGlobal('MediaRecorder', FakeRecorder) })
afterEach(() => vi.unstubAllGlobals())

it('records two takes one after another on one stream, and never closes the microphone', async () => {
  const stream = new FakeStream() as unknown as MediaStream
  const store = memoryStore()
  const first = await heldMicTake(stream)(store, 't1', 'witness')
  FakeRecorder.made[0].second('a')
  const one = await first.stop()
  expect(one.key).toBe('t1')
  expect(await read(one.blob)).toBe('alast')
  expect((stream as unknown as FakeStream).track.stopped).toBe(false)

  const second = await heldMicTake(stream)(store, 't2', 'witness')
  FakeRecorder.made[1].second('b')
  const two = await second.stop()
  expect(await read(two.blob)).toBe('blast')
  expect(FakeRecorder.made[1].stream).toBe(stream)
  expect((stream as unknown as FakeStream).track.stopped).toBe(false)
})

it('writes every second to the device as it is recorded, and hands each second to onChunk', async () => {
  const stream = new FakeStream() as unknown as MediaStream
  const store = memoryStore()
  const seen: string[] = []
  const take = await heldMicTake(stream, { onChunk: (b) => { void read(b).then((t) => seen.push(t)) } })(store, 't1', 'witness')
  FakeRecorder.made[0].second('a')
  await vi.waitFor(async () => expect(await store.get('blobs', 't1#00000')).toBeTruthy())
  await take.stop()
  await vi.waitFor(() => expect(seen.sort()).toEqual(['a', 'last']))
})

it('records in the format the screen asks for', async () => {
  const stream = new FakeStream() as unknown as MediaStream
  await heldMicTake(stream, { mimeType: 'audio/webm' })(memoryStore(), 't1', 'witness')
  expect(FakeRecorder.made[0].options).toMatchObject({ mimeType: 'audio/webm' })
})

it('cancel drops the take and still leaves the microphone open', async () => {
  const stream = new FakeStream() as unknown as MediaStream
  const store = memoryStore()
  const take = await heldMicTake(stream)(store, 't1', 'witness')
  FakeRecorder.made[0].second('a')
  await take.cancel()
  expect(await store.get('blobs', 't1#00000')).toBeUndefined()
  expect((stream as unknown as FakeStream).track.stopped).toBe(false)
})

it('openMic asks for the microphone at once, with the voice constraints', async () => {
  const getUserMedia = vi.fn(async () => new FakeStream())
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } })
  const asked = openMic()
  expect(getUserMedia).toHaveBeenCalledWith({ audio: MIC_CONSTRAINTS })
  await asked
})

it('openMic rejects where there is no microphone', async () => {
  vi.stubGlobal('navigator', {})
  await expect(openMic()).rejects.toThrow('no microphone')
})

it('a recorder the phone already ended by itself (a call, the app put away) still stops at once, with what it had', async () => {
  const stream = new FakeStream() as unknown as MediaStream
  const take = await heldMicTake(stream)(memoryStore(), 't1', 'witness')
  const r = FakeRecorder.made[0]
  r.second('a')
  // Ended on its own: no stop event will come after this.
  r.state = 'inactive'
  r.stop = () => {}
  const done = await take.stop()
  expect(await read(done.blob)).toBe('a')
})

it('a recorder that errors on stop still stops, with what it had', async () => {
  const stream = new FakeStream() as unknown as MediaStream
  const take = await heldMicTake(stream)(memoryStore(), 't1', 'witness')
  const r = FakeRecorder.made[0] as FakeRecorder & { onerror?: (() => void) | null }
  r.second('a')
  r.stop = () => { r.state = 'inactive'; queueMicrotask(() => r.onerror?.()) }
  const done = await take.stop()
  expect(await read(done.blob)).toBe('a')
})
