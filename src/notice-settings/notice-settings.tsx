'use client'
// EACH PERSON'S NOTIFICATION SETTINGS (spec approved 2026-12-06 with the shared notification bell design): This phone
// (the push state, Turn on, Send a test), What buzzes your phone (each kind: Buzz, Bell only or Off; Off hides it from
// the bell too), and Quiet hours (Hold buzzes at night, from and to). The app knows the phone and the person's choices;
// the settings draw what the app says and call it back. The phone's own prompt comes only from the tap on Turn on.
import { useId, useRef, useState, type KeyboardEvent } from 'react'
import { PushInstallSheet, type PushOptInWords, type PushState } from '../push-opt-in/push-opt-in.js'

export type NoticeChannel = 'buzz' | 'bell' | 'off'
export interface NoticeKindSetting {
  id: string
  name: string
  detail: string
  value: NoticeChannel
  /** The tile it is news from ("Cowitness"). Kinds with the same group fold into one row that says how they are set, so
   *  forty kinds are ten rows. A kind alone in its group stays a row of its own. Added 2026-12-25. */
  group?: string
}

export interface NoticeSettingsWords {
  phone: string
  kinds: string
  quiet: string
  note: string
  channel: Record<NoticeChannel, string>
  /** How a closed group is set, from how many of its kinds take each channel. */
  groupLine: (count: Record<NoticeChannel, number>) => string
  quietName: string
  quietLine: string
  from: string
  to: string
  /** How a time is shown beside From and To. Default: 12-hour, "10:00 PM". */
  time: (hhmm: string) => string
  phoneState: Record<'install' | 'ask' | 'denied' | 'on', { name: string; line: (app: string) => string }>
  how: string
  turnOn: string
  test: string
}
const twelve = (hhmm: string) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm)
  if (!m) return hhmm
  const h = Number(m[1]) % 24
  return `${h % 12 === 0 ? 12 : h % 12}:${m[2]} ${h < 12 ? 'AM' : 'PM'}`
}
export const defaultNoticeSettingsWords: NoticeSettingsWords = {
  phone: 'This phone',
  kinds: 'What buzzes your phone',
  quiet: 'Quiet hours',
  note: 'Everything still shows in the bell. "Off" hides it from the bell too.',
  channel: { buzz: 'Buzz', bell: 'Bell only', off: 'Off' },
  groupLine: (c) => {
    const said = ([['buzz', 'buzz'], ['bell', 'bell only'], ['off', 'off']] as const).filter(([k]) => c[k] > 0)
    return said.length === 1 ? `All ${said[0][1]}` : said.map(([k, word]) => `${c[k]} ${word}`).join(', ')
  },
  quietName: 'Hold buzzes at night',
  quietLine: 'Nothing buzzes then. It waits in the bell.',
  from: 'From',
  to: 'To',
  time: twelve,
  phoneState: {
    install: { name: 'Not on your Home Screen yet', line: () => 'Add the app to your Home Screen to get buzzes.' },
    ask: { name: 'Buzzes are not on yet', line: () => 'Your phone will ask once.' },
    denied: { name: 'Turned off in your phone’s Settings', line: (app) => `Settings, Notifications, ${app}.` },
    on: { name: 'Buzzes are on for this phone', line: () => 'Checked just now with the server.' },
  },
  how: 'How',
  turnOn: 'Turn on',
  test: 'Send a test',
}

export interface NoticeSettingsProps {
  /** The app's name, as the phone's Settings show it. */
  appName: string
  phone: {
    state: PushState
    /** Asks the phone. Called only from the tap on Turn on. */
    onTurnOn: () => void
    onTest: () => void
    /** Called when the Home Screen steps open (install). */
    onShowHow?: () => void
    /** Why the server refused this phone ("This phone is already set up for another member"). Replaces the line. */
    refused?: string
  }
  kinds: NoticeKindSetting[]
  onKind: (id: string, value: NoticeChannel) => void
  quiet: {
    on: boolean
    /** "HH:MM", 24 hours, in the phone's own time zone. */
    from: string
    to: string
    onToggle: (on: boolean) => void
    onChange: (from: string, to: string) => void
  }
  words?: Partial<NoticeSettingsWords>
  /** The install steps' words (the push opt-in's), for an app that translates them. Added 0.7.10. */
  installWords?: Partial<PushOptInWords>
  className?: string
}

const CHANNELS: NoticeChannel[] = ['buzz', 'bell', 'off']

function Channel({ kind, onKind, w }: { kind: NoticeKindSetting; onKind: NoticeSettingsProps['onKind']; w: NoticeSettingsWords }) {
  const group = useRef<HTMLDivElement>(null)
  const pick = (v: NoticeChannel, focus: boolean) => {
    onKind(kind.id, v)
    if (focus) group.current?.querySelector<HTMLElement>(`[data-value="${v}"]`)?.focus()
  }
  const key = (e: KeyboardEvent) => {
    const i = CHANNELS.indexOf(kind.value)
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
    if (!step) return
    e.preventDefault()
    pick(CHANNELS[(i + step + CHANNELS.length) % CHANNELS.length], true)
  }
  return (
    <div ref={group} role="radiogroup" aria-label={kind.name} className="ss-nset-seg" onKeyDown={key}>
      {CHANNELS.map((c) => (
        <button key={c} type="button" role="radio" aria-checked={kind.value === c} tabIndex={kind.value === c ? 0 : -1}
          data-value={c} className="ss-nset-option" onClick={() => pick(c, false)}>{w.channel[c]}</button>
      ))}
    </div>
  )
}

function KindRow({ kind, group, onKind, w }: { kind: NoticeKindSetting; group?: string; onKind: NoticeSettingsProps['onKind']; w: NoticeSettingsWords }) {
  return (
    <div className="ss-nset-row" data-kind="">
      <div className="ss-nset-text">
        <div className="ss-nset-name">{kind.name}</div>
        <div className="ss-nset-detail">{group && group !== kind.name ? `${group}. ` : ''}{kind.detail}</div>
      </div>
      <Channel kind={kind} onKind={onKind} w={w} />
    </div>
  )
}

function Group({ name, kinds, onKind, w }: { name: string; kinds: NoticeKindSetting[]; onKind: NoticeSettingsProps['onKind']; w: NoticeSettingsWords }) {
  const [open, setOpen] = useState(false)
  const id = `ss-nset-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}-group`
  const count = { buzz: 0, bell: 0, off: 0 }
  for (const k of kinds) count[k.value]++
  return (
    <div className="ss-nset-group" data-open={open ? '' : undefined}>
      <button type="button" className="ss-nset-door" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)}>
        <span className="ss-nset-text"><span className="ss-nset-name">{name}</span><span className="ss-nset-detail">{w.groupLine(count)}</span></span>
        <svg className="ss-nset-arrow" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
      </button>
      {open && <div id={id} className="ss-nset-inside">{kinds.map((k) => <KindRow key={k.id} kind={k} onKind={onKind} w={w} />)}</div>}
    </div>
  )
}

/** Kinds in the order given, those of one group together where the first of them stands. */
function grouped(kinds: NoticeKindSetting[]): { group?: string; kinds: NoticeKindSetting[] }[] {
  const out: { group?: string; kinds: NoticeKindSetting[] }[] = []
  for (const k of kinds) {
    const at = k.group ? out.find((g) => g.group === k.group) : undefined
    if (at) at.kinds.push(k)
    else out.push({ group: k.group, kinds: [k] })
  }
  return out
}

export function NoticeSettings(p: NoticeSettingsProps) {
  const w = { ...defaultNoticeSettingsWords, ...p.words }
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const [steps, setSteps] = useState(false)
  const st = p.phone.state === 'later' ? 'ask' : p.phone.state
  const ps = w.phoneState[st]
  const head = (key: string, text: string) => <h2 id={`ss-nset-${uid}-${key}`} className="ss-nset-head">{text}</h2>
  const labelled = (key: string) => ({ 'aria-labelledby': `ss-nset-${uid}-${key}` })
  const button = st === 'install'
    ? <button type="button" className="ss-nset-btn" onClick={() => { setSteps(true); p.phone.onShowHow?.() }}>{w.how}</button>
    : st === 'ask'
      ? <button type="button" className="ss-nset-btn" onClick={p.phone.onTurnOn}>{w.turnOn}</button>
      : st === 'on'
        ? <button type="button" className="ss-nset-btn" data-quiet="" onClick={p.phone.onTest}>{w.test}</button>
        : null
  const quietId = `ss-nset-${uid}-quietname`
  return (
    <div className={['ss-nset', p.className].filter(Boolean).join(' ')}>
      <section className="ss-nset-section" {...labelled('phone')}>
        {head('phone', w.phone)}
        <div className="ss-nset-card">
          <div className="ss-nset-row" data-phone={st}>
            <div className="ss-nset-line">
              <div className="ss-nset-text">
                <div className="ss-nset-name">{ps.name}</div>
                <div className="ss-nset-detail" data-refused={p.phone.refused ? '' : undefined}>{p.phone.refused ?? ps.line(p.appName)}</div>
              </div>
              {button}
            </div>
          </div>
        </div>
      </section>

      <section className="ss-nset-section" {...labelled('kinds')}>
        {head('kinds', w.kinds)}
        <div className="ss-nset-card">
          {grouped(p.kinds).map((g) => (g.group && g.kinds.length > 1
            ? <Group key={g.group} name={g.group} kinds={g.kinds} onKind={p.onKind} w={w} />
            : <KindRow key={g.kinds[0].id} kind={g.kinds[0]} group={g.group} onKind={p.onKind} w={w} />))}
        </div>
        <p className="ss-nset-note">{w.note}</p>
      </section>

      <section className="ss-nset-section" {...labelled('quiet')}>
        {head('quiet', w.quiet)}
        <div className="ss-nset-card">
          <div className="ss-nset-row">
            <div className="ss-nset-line">
              <div className="ss-nset-text">
                <div id={quietId} className="ss-nset-name">{w.quietName}</div>
                <div className="ss-nset-detail">{w.quietLine}</div>
              </div>
              <button type="button" role="switch" aria-checked={p.quiet.on} aria-labelledby={quietId}
                className="ss-nset-switch" onClick={() => p.quiet.onToggle(!p.quiet.on)} />
            </div>
            {p.quiet.on && (
              <div className="ss-nset-times">
                <label className="ss-nset-time">
                  <span className="ss-nset-time-word" aria-hidden="true">{w.from} {w.time(p.quiet.from)}</span>
                  <input type="time" aria-label={w.from} value={p.quiet.from} onChange={(e) => { if (e.target.value) p.quiet.onChange(e.target.value, p.quiet.to) }} />
                </label>
                <label className="ss-nset-time">
                  <span className="ss-nset-time-word" aria-hidden="true">{w.to} {w.time(p.quiet.to)}</span>
                  <input type="time" aria-label={w.to} value={p.quiet.to} onChange={(e) => { if (e.target.value) p.quiet.onChange(p.quiet.from, e.target.value) }} />
                </label>
              </div>
            )}
          </div>
        </div>
      </section>
      <PushInstallSheet open={steps} onClose={() => setSteps(false)} appName={p.appName} words={p.installWords} />
    </div>
  )
}
