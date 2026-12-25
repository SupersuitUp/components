// THE PEOPLE, AT THE TOP OF THE HOME. An app for five people opens on those five people, not on a list of features. Each
// face opens what that person shared; a ring says there is something new from them, and is said in words too.
import type { ElementType, ReactNode } from 'react'
import { Face, faceTones, type FacePerson } from './face.js'

export interface PeoplePerson extends FacePerson {
  /** Where their face goes. Without it the face is only a picture. */
  href?: string
  /** How many new things they shared. Any above 0 draws the ring. */
  fresh?: number
}
export interface PeopleWords { list: string; fresh: (n: number) => string }
export const defaultPeopleWords: PeopleWords = { list: 'People', fresh: (n) => `${n} new` }
export interface PeopleProps {
  people: PeoplePerson[]
  /** Everyone in the app, in the order they joined. A home often draws the freshest person first: with this, that
   *  order does not recolour anyone. Without it the colours follow the order of `people`. */
  everyone?: readonly string[]
  size?: number
  /** After the last face, such as an invite. */
  end?: { label: string; href: string; icon: ReactNode }
  linkAs?: ElementType
  words?: Partial<PeopleWords>
  className?: string
}

export function People({ people, everyone, size = 60, end, linkAs, words, className }: PeopleProps) {
  const w = { ...defaultPeopleWords, ...words }
  const Link = linkAs ?? 'a'
  const tones = faceTones(everyone ?? people.map((p) => p.id))
  return (
    <ul className={['ss-people', className].filter(Boolean).join(' ')} aria-label={w.list}>
      {people.map((p) => {
        const inner = <><Face person={p} size={size} tone={tones[p.id]} fresh={!!p.fresh} /><span className="ss-people-name" aria-hidden="true">{p.name}</span></>
        const said = p.fresh ? `${p.name}, ${w.fresh(p.fresh)}` : p.name
        return <li key={p.id}>{p.href
          ? <Link href={p.href} className="ss-people-one" aria-label={said}>{inner}</Link>
          : <span className="ss-people-one" role="img" aria-label={said}>{inner}</span>}</li>
      })}
      {end && <li><Link href={end.href} className="ss-people-one"><span className="ss-people-end" style={{ width: size, height: size }} aria-hidden="true">{end.icon}</span><span className="ss-people-name">{end.label}</span></Link></li>}
    </ul>
  )
}
