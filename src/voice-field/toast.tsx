'use client'
// THE TOAST: everything the box does not say inside itself (a blocked microphone, a take too short,
// a restored note) is said in a toast, so nothing ever squeezes the box.
//
// An app with its own toasts passes `toast={its own}` to the field and never renders this. An app
// without one renders <VoiceToasts /> once, anywhere on the page, and the field's default reaches it.
import { useEffect, useState } from 'react'

export type ToastTone = 'info' | 'warn'
export interface VoiceToast { id?: string; text: string; tone?: ToastTone; ms?: number }
export type ToastFn = (t: VoiceToast) => void

type Shown = Required<Pick<VoiceToast, 'id' | 'text' | 'tone' | 'ms'>>
let shown: Shown[] = []
const listeners = new Set<(t: Shown[]) => void>()
const timers = new Map<string, ReturnType<typeof setTimeout>>()
const tell = () => listeners.forEach((l) => l(shown))

export const voiceToast: ToastFn = ({ id = `t${Date.now()}${Math.random()}`, text, tone = 'info', ms = 4000 }) => {
  // One toast per id: a second "restored" replaces the first instead of stacking.
  shown = [...shown.filter((t) => t.id !== id), { id, text, tone, ms }].slice(-2)
  clearTimeout(timers.get(id))
  timers.set(id, setTimeout(() => { shown = shown.filter((t) => t.id !== id); timers.delete(id); tell() }, ms))
  tell()
}

export function clearVoiceToasts() { for (const t of timers.values()) clearTimeout(t); timers.clear(); shown = []; tell() }

export function VoiceToasts({ className }: { className?: string }) {
  const [list, setList] = useState(shown)
  useEffect(() => { listeners.add(setList); return () => { listeners.delete(setList) } }, [])
  return (
    <div data-vf-toasts="" className={`vf-toasts${className ? ` ${className}` : ''}`} role="status" aria-live="polite">
      {list.map((t) => <div key={t.id} className="vf-toast" data-tone={t.tone}>{t.text}</div>)}
    </div>
  )
}
