'use client'
// A RECORDING KEPT ON THIS DEVICE, drawn inside the box (approved 2026-11-30): play, its waveform, how long it
// runs, and remove. Every target is 44 px. The waveform is read from the audio when the browser can decode it,
// else from its bytes, so one recording always draws the same shape.
import { useEffect, useRef, useState } from 'react'
import { barsFromSamples, clock, PEAK_READINGS, resampleBars } from './rules.js'
import type { VoiceFieldWords } from './words.js'

async function bars(blob: Blob, n: number): Promise<number[]> {
  const AC = (globalThis as { AudioContext?: typeof AudioContext }).AudioContext
  try {
    const buf = await blob.arrayBuffer()
    if (AC) {
      try {
        const ctx = new AC()
        const audio = await ctx.decodeAudioData(buf.slice(0))
        void ctx.close()
        return barsFromSamples(audio.getChannelData(0), n)
      } catch { /* not decodable here: fall back to the bytes */ }
    }
    return barsFromSamples(Array.from(new Uint8Array(buf), (b) => (b - 128) / 128), n)
  } catch { return barsFromSamples([], n) }
}

/** A file name for a kept take: when it was saved, and the extension its type plays as. */
export function takeFileName(type: string, at = new Date()): string {
  const t = (type || '').split(';')[0].trim()
  const ext = t === 'audio/mp4' || t === 'audio/x-m4a' || t === 'audio/aac' ? 'm4a' : t === 'audio/webm' ? 'webm' : t === 'audio/ogg' ? 'ogg'
    : t === 'audio/wav' || t === 'audio/x-wav' ? 'wav' : t === 'audio/mpeg' ? 'mp3' : 'm4a'
  const pad = (n: number) => String(n).padStart(2, '0')
  return `recording-${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}-${pad(at.getHours())}${pad(at.getMinutes())}.${ext}`
}

/** Bars that fit a row `width` px wide: 3 px each, 3 px apart. */
const fit = (width: number) => Math.max(1, Math.floor((width + 3) / 6))

export function SavedTake({ blob, ms, words, onRemove }: { blob: Blob | undefined; ms: number; words: VoiceFieldWords; onRemove(): void }) {
  // The take is read once at PEAK_READINGS; the row's width decides how many bars draw (32 until it is measured).
  const [peaks, setPeaks] = useState<number[]>(() => barsFromSamples([], PEAK_READINGS))
  const [count, setCount] = useState(32)
  const heights = resampleBars(peaks, count)
  const wave = useRef<HTMLSpanElement | null>(null)
  const [playing, setPlaying] = useState(false)
  const audio = useRef<HTMLAudioElement | null>(null)
  useEffect(() => {
    let live = true
    if (blob) void bars(blob, PEAK_READINGS).then((h) => { if (live) setPeaks(h) })
    return () => { live = false }
  }, [blob])
  useEffect(() => {
    const el = wave.current
    if (!el || typeof ResizeObserver !== 'function') return
    const read = () => { const w = el.getBoundingClientRect().width; if (w > 0) setCount(fit(w)) }
    read()
    const ro = new ResizeObserver(read)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  useEffect(() => () => {
    const a = audio.current
    if (a) { a.pause(); if (a.src.startsWith('blob:')) URL.revokeObjectURL(a.src) }
  }, [])
  const toggle = () => {
    if (!blob) return
    if (!audio.current) {
      const url = typeof URL.createObjectURL === 'function' ? URL.createObjectURL(blob) : ''
      audio.current = new Audio(url)
      audio.current.onended = () => setPlaying(false)
    }
    if (playing) { audio.current.pause(); setPlaying(false) } else { void audio.current.play()?.catch?.(() => setPlaying(false)); setPlaying(true) }
  }
  // Save to the device: the take's own bytes as a file, from a link made at the tap and let go after it.
  const save = () => {
    if (!blob || typeof URL.createObjectURL !== 'function') return
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = takeFileName(blob.type)
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
  }
  return (
    <div data-saved-take="" className="vf-take">
      <button type="button" className="vf-play" aria-label={playing ? words.pause() : words.play()} onClick={toggle} disabled={!blob}>
        {playing
          ? <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor" /></svg>
          : <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4.5v15l12-7.5z" fill="currentColor" /></svg>}
      </button>
      <span ref={wave} className="vf-wave" aria-hidden="true">{heights.map((h, i) => <span key={i} style={{ height: `${Math.round(h * 100)}%` }} />)}</span>
      <span className="vf-dur">{clock(ms / 1000)}</span>
      <button type="button" className="vf-save" aria-label={words.download?.() ?? 'Save recording to this device'} title={words.download?.() ?? 'Save recording to this device'} onClick={save} disabled={!blob}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14" /></svg>
      </button>
      <button type="button" className="vf-remove" aria-label={words.remove()} onClick={onRemove}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
    </div>
  )
}
