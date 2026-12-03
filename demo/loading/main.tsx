// Every loading piece and state, live, in Maison Dawn and Maison Night: `npx vite demo/loading`. The page follows the
// approved mockup (specs/loading/approved-2026-12-03.html): `?part=page|skeleton|busy|steps|slow|working` shows one
// piece, `?theme=dawn|night` one theme (both by default), and `?shot=1` freezes every animation 2.6 s in, as the
// mockup's pictures are. The reduced-motion cells copy the stylesheets' own reduced-motion rules onto one cell, since
// a page cannot ask for less motion for one element. Every send and every job is a timer, never a network call.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import '../../src/row/styles.css'
import '../../src/empty-state/styles.css'
// Loaded the way the built package ships it, inside the `components` layer (scripts/copy-css.mjs), so the app-look state
// below shows an app's own class beating the library as it does in an app.
import loadingCss from '../../src/loading/styles.css?raw'
import '../../src/loading/page-loader.css'
import { compileTheme } from '../../src/theme/compile.ts'
import dawn from '../../themes/maison-dawn.theme.json'
import night from '../../themes/maison-night.theme.json'
import { Row, RowList } from '../../src/row/index.js'
import { StatusLine, type StatusState } from '../../src/empty-state/index.js'
import {
  BusyButton, LoaderLine, PageLoader, SavedCopyNote, SkeletonRows, StepProgress, WorkingIndicator, openingWords, readingWords,
} from '../../src/loading/index.js'

const q = new URLSearchParams(location.search)
const PART = q.get('part')
const THEMES = q.get('theme') === 'night' ? ['night'] : q.get('theme') === 'dawn' ? ['dawn'] : ['dawn', 'night']

const style = document.createElement('style')
style.textContent = `@layer theme, base, components, utilities;\n@layer components {\n${loadingCss}\n}\n` + compileTheme(dawn as never).css + compileTheme(night as never).css + `
* { box-sizing: border-box; }
.band { background: var(--background); color: var(--foreground); padding: 32px 16px 48px; }
.band:last-child { min-height: 100vh; }
@media (min-width: 900px) { .band { padding: 40px 40px 56px; } }
.band-in { max-width: 1360px; margin: 0 auto; }
.eyebrow { font-size: 12px; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: var(--muted-foreground); margin: 0 0 10px; }
h2.part { font-family: var(--font-display, Georgia, serif); font-weight: 400; font-size: 30px; line-height: 1.1; margin: 0 0 6px; }
.sub { font-size: 14px; line-height: 1.45; color: var(--muted-foreground); margin: 0 0 18px; max-width: 46rem; }
h3.sub-h { font-size: 13px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; color: var(--muted-foreground); margin: 28px 0 12px; }
section.piece { padding-top: 40px; margin-top: 40px; border-top: 1px solid var(--border); }
section.piece:first-of-type { border-top: 0; margin-top: 0; padding-top: 8px; }
.states { display: grid; grid-template-columns: 1fr; gap: 26px; }
@media (min-width: 900px) { .states { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 28px 32px; } }
.states > div { min-width: 0; }
.tag { display: flex; align-items: center; gap: 10px; margin: 0 0 4px; }
.num { flex: none; width: 26px; height: 26px; border-radius: 50%; box-shadow: inset 0 0 0 1.5px var(--accent-ink); color: var(--accent-ink); font-size: 14px; font-weight: 600; display: flex; align-items: center; justify-content: center; }
.tag b { font-size: 16px; font-weight: 600; }
.hint { font-size: 13px; line-height: 1.45; color: var(--muted-foreground); margin: 0 0 10px 36px; }
.stage { background: var(--background); border-radius: 16px; box-shadow: 0 0 0 1px var(--border); padding: 14px 16px 18px; overflow: hidden; }
.stage.flush { padding: 0; }
.stage.card { background: var(--card); }
.demo-still *, .demo-still *::before, .demo-still *::after { animation: none !important; transition: none !important; }
.demo-still .ss-load-words { color: var(--muted-foreground) !important; background: none !important; }
.demo-unpainted .ss-sheets { visibility: hidden; }
.arrive { display: flex; gap: 10px; }
.arrive > div { flex: 1; min-width: 0; padding: 10px; border-radius: 10px; box-shadow: 0 0 0 1px var(--border); }
.arrive b { display: block; font-family: var(--font-display, Georgia, serif); font-weight: 400; font-size: 18px; }
.arrive span { font-size: 13px; }
.arrive small { display: block; margin-top: 6px; font-size: 12px; color: var(--muted-foreground); }
.field { min-height: 48px; border-radius: 14px; background: var(--field, var(--card)); box-shadow: inset 0 0 0 1px var(--input); padding: 12px 14px; font-size: 16px; margin-bottom: 10px; }
.job { background: var(--card); border-radius: 18px; box-shadow: 0 0 0 1px var(--border); padding: 18px 18px 20px; }
.job h5 { margin: 0 0 4px; font-family: var(--font-display, Georgia, serif); font-weight: 400; font-size: 24px; }
.job p { margin: 0 0 16px; font-size: 15px; color: var(--muted-foreground); }
.app-pill { min-height: 48px; border-radius: 9999px; padding: 0 20px; font-size: 16px; background: var(--foreground); color: var(--background); border: 0; }
.app-pill.line { background: transparent; color: var(--foreground); box-shadow: inset 0 0 0 1px var(--border); }
.clock { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 600; color: var(--accent-ink); margin-bottom: 8px; }
.clock::before { content: ""; width: 7px; height: 7px; border-radius: 50%; background: currentColor; }
/* A screen: one markup, a phone column under 900 px, a side menu and panes from 900 px. */
.screen { border-radius: 22px; overflow: hidden; box-shadow: 0 0 0 1px var(--border); background: var(--background); }
.scr-top { display: flex; align-items: center; height: 52px; padding: 0 16px; font-family: var(--font-display, Georgia, serif); font-size: 22px; }
.scr-body { display: grid; grid-template-columns: 1fr; }
.side, .listpane { display: none; }
.mainpane { padding: 4px 16px 24px; min-width: 0; }
@media (min-width: 900px) {
  .screen { border-radius: 12px; height: 720px; }
  .scr-top { display: none; }
  .scr-body { grid-template-columns: 220px 360px 1fr; height: 100%; }
  .scr-body.nolist { grid-template-columns: 220px 1fr; }
  .side { display: flex; flex-direction: column; gap: 2px; padding: 18px 12px; border-right: 1px solid var(--border); background: color-mix(in oklab, var(--background), var(--foreground) 3%); }
  .side b { font-family: var(--font-display, Georgia, serif); font-weight: 400; font-size: 21px; padding: 4px 8px 18px; }
  .side span { min-height: 40px; display: flex; align-items: center; padding: 0 10px; border-radius: 10px; font-size: 15px; }
  .side span.sel { background: var(--secondary); font-weight: 600; }
  .listpane { display: block; border-right: 1px solid var(--border); overflow: hidden; }
  .listpane h6 { display: flex; align-items: center; height: 64px; margin: 0; padding: 0 16px; font-family: var(--font-display, Georgia, serif); font-weight: 400; font-size: 26px; }
  .mainpane { padding: 28px 48px; overflow: hidden; }
  .phone-only { display: none !important; }
}
@media (max-width: 899px) { .desk-only { display: none !important; } }
.pane-empty { height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; text-align: center; }
.pane-empty b { font-family: var(--font-display, Georgia, serif); font-weight: 400; font-size: 26px; }
.pane-empty span { font-size: 15px; color: var(--muted-foreground); }
`
document.head.appendChild(style)

const MAC = 'your Mac'
const PHONE = 'This phone' as const
const NOW = Date.now()
const MIN = 60_000

function State({ n, title, hint, children }: { n: number | string; title: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <p className="tag"><span className="num">{n}</span><b>{title}</b></p>
      {hint && <p className="hint">{hint}</p>}
      {children}
    </div>
  )
}
function Piece({ id, title, sub, children }: { id: string; title: string; sub: string; children: ReactNode }) {
  if (PART && PART !== id) return null
  return <section className="piece"><h2 className="part">{title}</h2><p className="sub">{sub}</p>{children}</section>
}
function Screen({ nav, list, children, top }: { nav: string; list?: ReactNode; children: ReactNode; top: string }) {
  return (
    <div className="screen">
      <div className="scr-top">{top}</div>
      <div className={`scr-body${list ? '' : ' nolist'}`}>
        <div className="side"><b>Supertools</b>{['Home', 'Reviews', 'People', 'Running'].map((n) => <span key={n} className={n === nav ? 'sel' : ''}>{n}</span>)}</div>
        {list && <div className="listpane"><h6>{nav}</h6>{list}</div>}
        <div className="mainpane">{children}</div>
      </div>
    </div>
  )
}

/* ---------- 1. Page loader ---------- */
function PageStates() {
  const review = openingWords('review', MAC)
  return (
    <Piece id="page" title="1. Page loader" sub="A drawing in the shape of a page, and one line of words under it. The words are in the page from the first frame for a screen reader, and come into sight with the drawing.">
      <div className="states">
        <State n={1} title="Sheets (the default)" hint="Three sheets drop onto a stack; the top one lays out its lines. 5.6 s a loop."><div className="stage"><PageLoader words={review} /></div></State>
        <State n={2} title="Ink" hint="Each line fills with ink, with a nib at the tip. 5.2 s a loop."><div className="stage"><PageLoader drawing="ink" words={openingWords('plan', MAC)} /></div></State>
        <State n={3} title="Letter" hint="A sealed letter opens in two folds, rests, and folds again. 6.4 s a loop."><div className="stage"><PageLoader drawing="letter" words={openingWords('letter', MAC)} /></div></State>
        <State n={4} title="Before the drawing paints" hint="Here the drawing is hidden, so the words wait, at opacity 0, and show alone after 4 s."><div className="stage demo-unpainted"><PageLoader words={review} /></div></State>
        <State n={5} title="Reduced motion" hint="The finished picture, still. The words show at once, plain."><div className="stage demo-still"><PageLoader words={review} /></div></State>
        <State n={6} title="Line size" hint="Words only, with the shine, for a section inside a screen.">
          <div className="stage card flush"><p style={{ margin: 0, padding: '14px 16px 0', fontWeight: 600 }}>Apps</p><LoaderLine words={readingWords('what this world runs')} /></div>
          <p className="hint" style={{ margin: '10px 0 6px' }}>7. Arrived: the page fades in over 220 ms, only after a wait.</p>
          <div className="arrive">{[0.25, 0.62, 1].map((o, i) => <div key={o}><div style={{ opacity: o }}><b>Spring launch plan</b><span>The launch moves to the first week of April.</span></div><small>{[0, 110, 220][i]} ms</small></div>)}</div>
        </State>
      </div>
      <h3 className="sub-h">In a screen</h3>
      <Screen nav="Reviews" top="Review"><PageLoader words={review} /></Screen>
    </Piece>
  )
}

/* ---------- 2. Skeleton rows ---------- */
function SkeletonStates() {
  return (
    <Piece id="skeleton" title="2. Skeleton rows" sub="Placeholders with the Row's own sizes, so nothing moves when the rows arrive. The words show after 1 s.">
      <div className="states">
        <State n={3} title="Avatar lead" hint="Circles, as People and Meetings use."><SkeletonRows lead="avatar" words="Opening your people." count={4} /></State>
        <State n={4} title="Icon lead with a time" hint="Squares and an end bar, as Recurrents uses."><SkeletonRows lead="icon" end="time" words="Opening your recurrents." count={4} /></State>
        <State n={5} title="No lead" hint="Bars only; the divider starts at 16 px."><SkeletonRows words="Opening your notes." count={4} /></State>
        <State n={6} title="Reduced motion" hint="Still bars, no shine."><div className="demo-still"><SkeletonRows lead="avatar" words="Opening your people." count={3} /></div></State>
        <State n={7} title="Arrived" hint="The real rows take the same places.">
          <RowList><Row title="Ada Lovelace" second="Met Tue" lead={{ initials: 'AL' }} end={{ time: 'Tue' }} /><Row title="Bo Ortiz" second="Texted Nov 28" lead={{ initials: 'BO', tone: 'accent' }} end={{ time: 'Nov 28' }} /><Row title="Cy Nakamura" second="Call 9:41" lead={{ initials: 'CN' }} end={{ time: '9:41' }} /></RowList>
        </State>
      </div>
      <h3 className="sub-h">In a screen</h3>
      <Screen nav="People" top="People" list={<SkeletonRows lead="avatar" look="pane" words="Opening your people." />}>
        <div className="phone-only"><SkeletonRows lead="avatar" words="Opening your people." /></div>
        <div className="desk-only pane-empty"><b>Nothing open</b><span>Pick a person on the left to see them here.</span></div>
      </Screen>
    </Piece>
  )
}

/* ---------- 3. Busy button ---------- */
function LiveSend() {
  const [state, setState] = useState<StatusState>('idle')
  const tries = useRef(0)
  const send = () => { setState('working'); return new Promise<void>((res) => setTimeout(() => { setState(++tries.current % 2 === 0 ? 'failed' : 'done'); res() }, 1200)) }
  return (
    <div>
      <div className="field">Thanks for the notes. I moved the launch to April.</div>
      <BusyButton label="Send" working="Sending" onClick={send} full />
      <StatusLine state={state} text={state === 'working' ? 'Sending' : state === 'done' ? 'Sent.' : state === 'failed' ? 'That did not send.' : undefined} onRetry={send} onHidden={() => setState('idle')} />
    </div>
  )
}
function BusyStates() {
  return (
    <Piece id="busy" title="3. Busy button" sub="It keeps its width and takes one tap. The status line under it says what happened.">
      <div className="states">
        <State n={1} title="Idle"><BusyButton label="Send" working="Sending" /><StatusLine state="idle" /></State>
        <State n={2} title="Working" hint="The same width; a second tap does nothing."><BusyButton label="Send" working="Sending" busy /><StatusLine state="working" text="Sending" /></State>
        <State n={3} title="Done" hint="Back to Send; the line says Sent. and goes after 4 s."><BusyButton label="Send" working="Sending" /><StatusLine state="done" text="Sent." /></State>
        <State n={4} title="Failed"><BusyButton label="Send" working="Sending" /><StatusLine state="failed" text="That did not send." onRetry={() => {}} /></State>
        <State n={5} title="Failed, no connection"><BusyButton label="Send" working="Sending" /><StatusLine state="failed" offline onRetry={() => {}} /></State>
        <State n={6} title="Long label" hint="It keeps the long label's width while it works."><div style={{ display: 'flex', gap: 10 }}><BusyButton label="Approve and send" working="Sending" /><BusyButton label="Approve and send" working="Sending" busy /></div></State>
        <State n="L" title="Live" hint="Send works, then fails, then works. A timer, not a network call."><LiveSend /></State>
        <State n="A" title="The app's own button" hint={'look="app": a 48 px pill from the app\'s class. Same width while it works; one tap.'}><div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}><BusyButton look="app" className="app-pill" label="Save for us to confirm" working="Saving" /><BusyButton look="app" className="app-pill" label="Save for us to confirm" working="Saving" busy /><BusyButton look="app" className="app-pill line" label="Send verse" working="Sending" busy /></div></State>
        <State n="Q" title="Quiet kind"><div style={{ display: 'flex', gap: 10 }}><BusyButton kind="quiet" label="Save" working="Saving" /><BusyButton kind="quiet" label="Save" working="Saving" busy /></div></State>
      </div>
    </Piece>
  )
}

/* ---------- 4. Step progress ---------- */
function LiveJob() {
  const [n, setN] = useState(4)
  useEffect(() => { if (q.get('shot')) return; const t = setInterval(() => setN((v) => (v >= 12 ? 0 : v + 1)), 900); return () => clearInterval(t) }, [])
  return <div className="job"><h5>Catch up</h5><p>Filing this week's meetings and messages.</p><StepProgress done={n} total={12} doing="Reading transcripts" ended={n === 12} /></div>
}
function StepStates() {
  return (
    <Piece id="steps" title="4. Step progress" sub="How far a job with steps has got. A job with no known count has its own form.">
      <div className="states">
        <State n={1} title="Known count"><StepProgress done={4} total={12} doing="Reading transcripts" /></State>
        <State n={2} title="Nearly done"><StepProgress done={11} total={12} doing="Filing people" /></State>
        <State n={3} title="Done" hint="The line stays until the person leaves."><StepProgress done={12} total={12} ended /></State>
        <State n={4} title="Some failed"><StepProgress done={11} total={12} failed={1} ended onRetryFailed={() => {}} /></State>
        <State n={5} title="Unknown count, none yet"><StepProgress done={0} /></State>
        <State n={6} title="Unknown count, some done"><StepProgress done={4} /></State>
        <State n={7} title="Reduced motion" hint="The segment stands still at the left."><div className="demo-still"><StepProgress done={0} /></div></State>
        <State n="L" title="Live, in a card"><LiveJob /></State>
      </div>
    </Piece>
  )
}

/* ---------- 5. Slow and offline ---------- */
function SlowStates() {
  const review = openingWords('review', MAC)
  return (
    <Piece id="slow" title="5. Slow and offline" sub="The loader that was already there stays in place. Only its words change, with Try again where a tap can help.">
      <div className="states">
        <State n={1} title="Slow, at 8 s" hint="The drawing keeps moving. Try again shows."><div className="stage"><span className="clock">8 s</span><PageLoader words={review} wait="slow" host={MAC} device={PHONE} onRetry={() => {}} /></div></State>
        <State n={2} title="Away" hint="Nothing answered. The drawing stops, still."><div className="stage"><span className="clock">no answer</span><PageLoader words={review} wait="away" host={MAC} device={PHONE} onRetry={() => {}} /></div></State>
        <State n={3} title="Offline" hint="No Try again: nothing can work until the connection comes back."><div className="stage"><span className="clock">offline</span><PageLoader words={review} wait="offline" host={MAC} device={PHONE} onRetry={() => {}} /></div></State>
        <State n={4} title="Busy" hint="The host answered &quot;not now&quot;."><div className="stage card flush"><LoaderLine words={review} wait="busy" host={MAC} device={PHONE} onRetry={() => {}} /></div>
          <p className="hint" style={{ margin: '12px 0 6px' }}>With a server, not a Mac:</p>
          <div className="stage card flush"><LoaderLine words={openingWords('list')} wait="slow" device={PHONE} onRetry={() => {}} /></div></State>
        <State n={6} title="Skeleton rows, away" hint="The skeleton stays, still."><SkeletonRows lead="avatar" words="Opening your people." count={3} wait="away" host={MAC} device={PHONE} onRetry={() => {}} /></State>
        <State n={7} title="Saved copy" hint="Away or offline, with an earlier copy.">
          <SavedCopyNote time="9:41" host={MAC} device={PHONE} onRetry={() => {}} />
          <RowList><Row title="Ada Lovelace" second="Met Tue" lead={{ initials: 'AL' }} /><Row title="Bo Ortiz" second="Texted Nov 28" lead={{ initials: 'BO', tone: 'accent' }} /><Row title="Cy Nakamura" second="Call 9:41" lead={{ initials: 'CN' }} /></RowList>
        </State>
      </div>
      <h3 className="sub-h">In a screen</h3>
      <Screen nav="Reviews" top="Review"><PageLoader words={review} wait="away" host={MAC} device={PHONE} onRetry={() => {}} /></Screen>
    </Piece>
  )
}

/* ---------- 6. Working indicator ---------- */
const Repeat = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12a8 8 0 0 1 14-5l2 2M20 12a8 8 0 0 1-14 5l-2-2M20 4v5h-5M4 20v-5h5" /></svg>
const Run = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12h4l3-7 4 14 3-7h4" /></svg>
function RunningList({ look }: { look?: 'card' | 'pane' }) {
  const jobs: { title: string; second: string; icon: ReactNode; w: ReactNode; sel?: boolean }[] = [
    { title: 'Weekly review', second: 'Recurrent', icon: <Repeat />, w: <WorkingIndicator state="running" since={NOW - 4 * MIN} /> },
    { title: 'Draft the venue contract notes', second: 'Supersession', icon: <Run />, w: <WorkingIndicator state="waiting" since={NOW - 12 * MIN} />, sel: true },
    { title: 'Catch up', second: 'Job', icon: <Run />, w: <WorkingIndicator state="starting" host={MAC} /> },
    { title: 'Inbox triage', second: 'Recurrent', icon: <Repeat />, w: <WorkingIndicator state="quiet" since={NOW - 25 * MIN} /> },
    { title: 'Publish the album page', second: 'Job', icon: <Run />, w: <WorkingIndicator state="finished" at="9:41" /> },
    { title: 'Release the library', second: 'Job', icon: <Run />, w: <WorkingIndicator state="stopped" at="9:12" /> },
  ]
  return <RowList look={look}>{jobs.map((j) => <Row key={j.title} title={j.title} second={j.second} lead={{ icon: j.icon }} selected={look === 'pane' && j.sel} action={j.w} onClick={() => {}} titleLines={1} />)}</RowList>
}
function WorkingStates() {
  return (
    <Piece id="working" title="6. Working indicator" sub="A small live mark and the time it has run, at the end of a row.">
      <div className="states">
        <State n={1} title="Starting"><WorkingIndicator state="starting" host={MAC} /></State>
        <State n={2} title="Running, under a minute"><WorkingIndicator state="running" since={NOW - 20_000} /></State>
        <State n={3} title="Running"><WorkingIndicator state="running" since={NOW - 4 * MIN} /></State>
        <State n={4} title="Running, over an hour"><WorkingIndicator state="running" since={NOW - 72 * MIN} /></State>
        <State n={5} title="Waiting on you"><WorkingIndicator state="waiting" since={NOW - 12 * MIN} /></State>
        <State n={6} title="Quiet"><WorkingIndicator state="quiet" since={NOW - 25 * MIN} /></State>
        <State n={7} title="Finished"><WorkingIndicator state="finished" at="9:41" /></State>
        <State n={8} title="Stopped"><WorkingIndicator state="stopped" at="9:41" /></State>
        <State n={9} title="Reduced motion" hint="The dot, with no ring."><div className="demo-still"><WorkingIndicator state="running" since={NOW - 4 * MIN} /></div></State>
      </div>
      <h3 className="sub-h">In a screen</h3>
      <Screen nav="Running" top="Running" list={<RunningList look="pane" />}>
        <div className="phone-only"><RunningList /></div>
        <div className="desk-only"><PageLoader words={openingWords('supersession', MAC)} /></div>
      </Screen>
    </Piece>
  )
}

function Band({ theme }: { theme: string }) {
  return (
    <div className={`band theme-maison-${theme}`}>
      <div className="band-in">
        <p className="eyebrow">Maison {theme === 'night' ? 'Night' : 'Dawn'}</p>
        <PageStates /><SkeletonStates /><BusyStates /><StepStates /><SlowStates /><WorkingStates />
      </div>
    </div>
  )
}

createRoot(document.getElementById('root')!).render(<>{THEMES.map((t) => <Band key={t} theme={t} />)}</>)

// ?shot=1 freezes every animation 2.6 s in, so a screenshot is the same picture every time (as the mockup's are).
if (q.get('shot')) {
  const freeze = () => document.getAnimations().forEach((a) => { if (a.playState !== 'paused') { a.pause(); a.currentTime = 2600 } })
  setInterval(freeze, 50)
}
