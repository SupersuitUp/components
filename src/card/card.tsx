// A RAISED CARD: something that waits for an answer, with what it is, a line about it, and what can be done. Lists are
// rows and pages are the page itself; a card is only for a thing that stands apart, so a screen has one or a few.
import type { ReactNode } from 'react'

export interface CardProps {
  /** A picture at the left: a stack of prints, a face. */
  lead?: ReactNode
  title?: ReactNode
  /** The heading level the title takes. Default 2. */
  level?: 2 | 3
  /** One quiet line under the title. */
  line?: ReactNode
  /** Buttons under the words. */
  actions?: ReactNode
  children?: ReactNode
  /** `raised` (default) lifts off the page; `well` is pressed into it, for something at rest. */
  look?: 'raised' | 'well'
  className?: string
  'aria-label'?: string
}

export function Card({ lead, title, level = 2, line, actions, children, look = 'raised', className, ...rest }: CardProps) {
  const H = `h${level}` as 'h2' | 'h3'
  return (
    <section className={['ss-card', className].filter(Boolean).join(' ')} data-look={look} data-lead={lead != null ? '' : undefined} {...rest}>
      {lead != null && <div className="ss-card-lead">{lead}</div>}
      <div className="ss-card-main">
        {title != null && <H className="ss-card-title">{title}</H>}
        {line != null && <p className="ss-card-line">{line}</p>}
        {children}
        {actions != null && <div className="ss-card-actions">{actions}</div>}
      </div>
    </section>
  )
}
