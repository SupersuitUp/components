'use client'
// THE PUSH OPT-IN (spec approved 2026-12-06 with the shared notification bell design): the card at the top of the
// Notifications page that meets a phone where it is. An iPhone buzzes only for an app on its Home Screen (iOS 16.4
// and later) and asks once, so: install (with the steps in the library's ShellSheet), ask (Turn on, Not now), or
// denied (the exact Settings path). Nothing for on and later. The app works out the state (with
// `@supersuit/home-screen-app`) and passes it in. The phone's own prompt comes only from the tap on Turn on: never a
// pop-up when the app opens.
import { useId, useState, type ReactNode } from 'react'
import { ShellSheet } from '../app-shell/sheet.js'

/** Where this phone stands with buzzes. `later` is `ask` after Not now: nothing is drawn until the app asks again. */
export type PushState = 'install' | 'ask' | 'denied' | 'on' | 'later'

export interface PushOptInWords {
  installTitle: string
  installLine: (app: string) => string
  showHow: string
  askTitle: string
  askLine: string
  turnOn: string
  notNow: string
  deniedTitle: (app: string) => string
  deniedLine: (app: string) => string
  stepsTitle: (app: string) => string
  steps: (app: string) => ReactNode[]
  gotIt: string
}
export const defaultPushOptInWords: PushOptInWords = {
  installTitle: 'Get a buzz when someone replies to you',
  installLine: (app) => `Phones only allow it for apps on the Home Screen. Add ${app} there once, then open it from the icon.`,
  showHow: 'Show me how',
  askTitle: 'Want a buzz when someone replies to you?',
  askLine: 'Only things addressed to you buzz. Everything else waits here quietly. You can change it any time.',
  turnOn: 'Turn on',
  notNow: 'Not now',
  deniedTitle: (app) => `Buzzes are off for ${app}`,
  deniedLine: (app) => `Your phone has them turned off. Open Settings, then Notifications, then ${app}, and turn on Allow Notifications.`,
  stepsTitle: (app) => `Add ${app} to your Home Screen`,
  steps: (app) => [
    'Tap the Share button at the bottom of Safari.',
    <>Tap <b>Add to Home Screen</b>.</>,
    `Open ${app} from the new icon, then tap Turn on here.`,
  ],
  gotIt: 'Got it',
}

export interface PushInstallSheetProps {
  open: boolean
  onClose: () => void
  appName: string
  words?: Partial<PushOptInWords>
}

/** The Home Screen steps, in the library's ShellSheet: a sheet on a phone, a centred dialog from 1024 px. */
export function PushInstallSheet(p: PushInstallSheetProps) {
  const w = { ...defaultPushOptInWords, ...p.words }
  return (
    <ShellSheet open={p.open} onClose={p.onClose} title={w.stepsTitle(p.appName)} className="ss-optin-sheet">
      <ol className="ss-optin-steps">{w.steps(p.appName).map((s, i) => <li key={i}>{s}</li>)}</ol>
      <button type="button" className="ss-optin-btn" onClick={p.onClose}>{w.gotIt}</button>
    </ShellSheet>
  )
}

export interface PushOptInProps {
  state: PushState
  /** The app's name, as the phone's Home Screen and Settings show it. */
  appName: string
  /** Asks the phone. Called only from the tap on Turn on. */
  onTurnOn: () => void
  /** Hides the card until the next time someone replies to this person (the app sets `later`). */
  onNotNow: () => void
  /** Called when the Home Screen steps open. */
  onShowHow?: () => void
  words?: Partial<PushOptInWords>
  className?: string
}

export function PushOptIn(p: PushOptInProps) {
  const w = { ...defaultPushOptInWords, ...p.words }
  const [steps, setSteps] = useState(false)
  const titleId = `ss-optin-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  if (p.state === 'on' || p.state === 'later') return null
  const card = (title: string, line: string, buttons?: ReactNode) => (
    <section className={['ss-optin', p.className].filter(Boolean).join(' ')} aria-labelledby={titleId} data-state={p.state}>
      <h2 id={titleId} className="ss-optin-title">{title}</h2>
      <p className="ss-optin-line">{line}</p>
      {buttons && <div className="ss-optin-buttons">{buttons}</div>}
    </section>
  )
  if (p.state === 'install') {
    return <>
      {card(w.installTitle, w.installLine(p.appName),
        <button type="button" className="ss-optin-btn" onClick={() => { setSteps(true); p.onShowHow?.() }}>{w.showHow}</button>)}
      <PushInstallSheet open={steps} onClose={() => setSteps(false)} appName={p.appName} words={p.words} />
    </>
  }
  if (p.state === 'ask') {
    return card(w.askTitle, w.askLine, <>
      <button type="button" className="ss-optin-btn" onClick={p.onTurnOn}>{w.turnOn}</button>
      <button type="button" className="ss-optin-btn" data-quiet="" onClick={p.onNotNow}>{w.notNow}</button>
    </>)
  }
  return card(w.deniedTitle(p.appName), w.deniedLine(p.appName))
}
