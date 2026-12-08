// HANDS-FREE TAKES ON A HELD MICROPHONE (SPEC, "Hands-free takes", added 2026-12-08). Most screens record one take
// per press, and the field's mic opens and closes the microphone each time (defaultStartTake). A screen that records
// one take after another with no press per take (a live witnessing session: a take for each moment on screen, cut
// when the person moves on) opens the microphone ONCE, inside the press that starts it, with openMic(), and records
// each take on that stream with heldMicTake(stream). Each take runs the same chunk loop as every other take
// (@supersuit/suggest-a-change's recordStream: every second written to the device as it is recorded), and stopping
// or cancelling a take never closes the microphone. The screen closes the stream itself when it is done.
import { pickMime, recordStream } from '@supersuit/suggest-a-change/client'
import type { StartTake } from './recorder.js'

/** What a voice take asks the microphone for: one clean voice. */
export const MIC_CONSTRAINTS: MediaTrackConstraints = { echoCancellation: true, noiseSuppression: true, autoGainControl: true }

/** The microphone, asked for at once. Call it INSIDE the press, before anything is awaited, so iPhone Safari counts
 *  the press as the gesture. Rejects where the browser has no microphone. */
export function openMic(constraints: MediaTrackConstraints = MIC_CONSTRAINTS): Promise<MediaStream> {
  const md = (globalThis as { navigator?: Navigator }).navigator?.mediaDevices
  if (!md?.getUserMedia) return Promise.reject(new Error('no microphone'))
  return md.getUserMedia({ audio: constraints })
}

export interface HeldMicOptions {
  /** Each second of sound as it arrives, beside the device write (a screen with its own resend vault keeps it there too). */
  onChunk?(chunk: Blob): void
  /** Bits a second; default 64 kbps, as every voice take. */
  bitsPerSecond?: number
  /** The audio format, for a screen that already keeps its takes in one (one the browser supports). Default: the
   *  field's own choice, mp4 first. */
  mimeType?: string
}

/** A take on a microphone the screen already holds: the field's StartTake, minus opening and closing the microphone. */
export function heldMicTake(stream: MediaStream, o: HeldMicOptions = {}): StartTake {
  return async (store, key, questionId) => {
    const mime = o.mimeType || pickMime()
    const recorder = new MediaRecorder(stream, mime ? { mimeType: mime, audioBitsPerSecond: o.bitsPerSecond ?? 64_000 } : undefined)
    const take = await recordStream(store as never, key, { recorder, questionId, fallbackType: mime || 'audio/webm', release: () => {} })
    if (o.onChunk) {
      const write = recorder.ondataavailable
      recorder.ondataavailable = function (this: MediaRecorder, e: BlobEvent) {
        write?.call(this, e)
        if (e.data?.size) o.onChunk!(e.data)
      }
    }
    // A take on a held microphone outlives the press, so the phone can end its recorder by itself (a call, the app put
    // away), after which no stop event comes; and a recorder can error instead of stopping. Either way the screen
    // waiting on stop() gets what was recorded, never a wait.
    let stopping: Promise<Awaited<ReturnType<typeof take.stop>>> | null = null
    const ended = () => recorder.onstop?.(new Event('stop'))
    recorder.onerror = ended
    return {
      ...take,
      stop: () => {
        if (stopping) return stopping
        const already = recorder.state === 'inactive'
        stopping = take.stop()
        if (already) ended()
        return stopping
      },
    }
  }
}
