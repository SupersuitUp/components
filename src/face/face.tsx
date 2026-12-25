// WHO. A person's face, or their initial in a colour that is theirs in every screen and on every phone. These apps are
// for a handful of people who know each other, so a face says "from Mum" faster than any label. The colour comes from the
// person's id, never from the order of a list, so nobody's colour changes when someone joins.
import type { ReactNode } from 'react'

export interface FacePerson { id: string; name: string; src?: string }
export const FACE_TONES = 8

/** This person's colour, 0 to 7, the same everywhere. */
export function faceTone(id: string): number {
  let h = 2166136261
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619)
  return ((h ^ (h >>> 13)) >>> 0) % FACE_TONES
}

/** The colour of everyone in a group: each keeps their own unless two would match, then the later one takes the next free. */
export function faceTones(ids: readonly string[]): Record<string, number> {
  const used = new Set<number>(), out: Record<string, number> = {}
  for (const id of [...new Set(ids)].sort()) {
    let t = faceTone(id)
    if (used.size < FACE_TONES) while (used.has(t)) t = (t + 1) % FACE_TONES
    used.add(t); out[id] = t
  }
  return out
}

/** Two letters for "Member B" or "Aunt June", one for "Bo". */
export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const first = [...(parts[0] ?? '?')][0] ?? '?'
  const last = parts.length > 1 ? [...parts[parts.length - 1]][0] : ''
  return (first + last).toLocaleUpperCase()
}

export interface FaceProps {
  person: FacePerson
  /** Pixels across. Default 40. */
  size?: number
  tone?: number
  /** Something new from them: a ring in the accent. */
  fresh?: boolean
  /** Read the name. Leave out where the name is written beside it. */
  label?: string
  badge?: ReactNode
  /** One letter, for a small face in a stack. */
  short?: boolean
  className?: string
}

export function Face({ person, size = 40, tone, fresh, label, badge, short, className }: FaceProps) {
  return (
    <span className={['ss-face', className].filter(Boolean).join(' ')} data-tone={tone ?? faceTone(person.id)} data-fresh={fresh ? '' : undefined}
      style={{ ['--ss-face' as string]: `${size}px` }} {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}>
      <span className="ss-face-clip">{person.src ? <img src={person.src} alt="" loading="lazy" decoding="async" /> : short ? [...initialsOf(person.name)][0] : initialsOf(person.name)}</span>
      {badge != null && <span className="ss-face-badge">{badge}</span>}
    </span>
  )
}

export interface FacesProps {
  people: FacePerson[]
  /** The most drawn before "+N". Default 4. */
  max?: number
  size?: number
  /** Everyone in the app, so two people never share a colour. */
  everyone?: readonly string[]
  /** What the group is, read before the names: "Seen by". */
  label: string
  className?: string
}

/** A few faces, overlapped: who saw it, who is in it. Read as one sentence: "Seen by Ana, Teo and 2 more". */
export function Faces({ people, max = 4, size = 28, everyone, label, className }: FacesProps) {
  const tones = faceTones(everyone ?? people.map((p) => p.id))
  const shown = people.length > max ? people.slice(0, Math.max(1, max - 1)) : people
  const rest = people.length - shown.length
  const names = shown.map((p) => p.name)
  const said = rest ? `${names.join(', ')} and ${rest} more` : names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0] ?? 'nobody yet'
  return (
    <span role="img" aria-label={`${label} ${said}`} className={['ss-faces', className].filter(Boolean).join(' ')} style={{ ['--ss-face' as string]: `${size}px` }}>
      {shown.map((p) => <Face key={p.id} person={p} size={size} tone={tones[p.id]} short />)}
      {rest > 0 && <span className="ss-face" data-rest="" aria-hidden="true"><span className="ss-face-clip">+{rest}</span></span>}
    </span>
  )
}
