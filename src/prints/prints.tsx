// NEW MOMENTS, AS PRINTS. What someone you love just shared arrives as a small stack of photo prints on the table, their
// face on the corner: the one bold thing on a home, so everything around it stays quiet. A voice note or a few words is a
// paper slip in the same stack. The stack is a picture, not a control: the card or button around it is what opens.
import type { ReactNode } from 'react'
import { Face, type FacePerson } from '../face/index.js'

export interface Print {
  id: string
  /** The picture. Without one the print is a paper slip with `words` on it. */
  src?: string | null
  words?: string
  by: FacePerson
  /** Their colour in this app (the face part's `faceTones` of everyone), so the corner face matches the home. */
  tone?: number
  /** A mark on the picture, such as a play sign. */
  mark?: ReactNode
}
export interface PrintsProps {
  /** Newest first; the first lies on top. At most three are drawn. */
  prints: Print[]
  /** Pixels across one print. Default 116. */
  size?: number
  /** What the stack is, for a screen reader. Leave out where the card already says it. */
  label?: string
  words?: Partial<PrintsWords>
  className?: string
}
/** `voiceNote`: what a slip says when it has no words of its own. */
export interface PrintsWords { voiceNote: string }
export const defaultPrintsWords: PrintsWords = { voiceNote: 'A voice note' }
export const PRINTS_SHOWN = 3

export function Prints({ prints, size = 116, label, words, className }: PrintsProps) {
  const w = { ...defaultPrintsWords, ...words }
  const shown = prints.slice(0, PRINTS_SHOWN)
  if (!shown.length) return null
  return (
    <span className={['ss-prints', className].filter(Boolean).join(' ')} data-n={shown.length} style={{ ['--ss-print' as string]: `${size}px` }}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}>
      {shown.map((p, i) => (
        <span key={p.id} className="ss-print" data-at={i}>
          <span className="ss-print-face">{p.src
            ? <img src={p.src} alt="" decoding="async" fetchPriority={i === 0 ? 'high' : 'auto'} />
            : <span className="ss-print-words">{p.words || w.voiceNote}</span>}{p.mark != null && <span className="ss-print-mark">{p.mark}</span>}</span>
          {i === 0 && <Face person={p.by} tone={p.tone} size={Math.round(size * 0.31)} className="ss-print-by" />}
        </span>
      ))}
    </span>
  )
}
