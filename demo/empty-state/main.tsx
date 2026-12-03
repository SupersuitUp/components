// Every empty-state and status-line state, live, in Maison Dawn and Maison Night: `npx vite demo/empty-state`. The
// status lines in states 7 to 12 are fixed; the first one is live: Save works, then fails, then works again. The save
// is a timer, never a network call.
import { useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '../../src/empty-state/styles.css'
import { compileTheme } from '../../src/theme/compile.ts'
import dawn from '../../themes/maison-dawn.theme.json'
import night from '../../themes/maison-night.theme.json'
import { EmptyState, StatusLine, type StatusState } from '../../src/empty-state/index.js'

const style = document.createElement('style')
style.textContent = compileTheme(dawn as never).css + compileTheme(night as never).css
  + '.demo-cells { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 400px), 1fr)); gap: 0 24px; align-items: start; }'
  + '.demo-card { background: var(--card); border: 1px solid var(--border); border-radius: 16px; overflow: hidden; }'
  + '.demo-button { min-height: 48px; padding: 0 20px; border-radius: 14px; border: 0; background: var(--primary); color: var(--primary-foreground); font: inherit; font-weight: 600; }'
  + '.demo-button:disabled { opacity: .55; }'
document.head.appendChild(style)

const Cal = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M5 5h14v15H5zM5 10h14M9 3v4M15 3v4" /></svg>
const Pen = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z" /></svg>
const H = ({ children }: { children: string }) => <p style={{ margin: '22px 0 8px', fontWeight: 600, fontSize: 14 }}>{children}</p>
const Section = ({ head, children }: { head: string; children: React.ReactNode }) => (
  <div style={{ minWidth: 0 }}><H>{head}</H>{children}</div>
)

/** A save that takes 1.2 s and fails every second time, so every state of the line can be seen. No network. */
function LiveSave() {
  const [state, setState] = useState<StatusState>('idle')
  const tries = useRef(0)
  const save = () => {
    setState('working')
    setTimeout(() => setState(++tries.current % 2 === 0 ? 'failed' : 'done'), 1200)
  }
  return (
    <div>
      <button type="button" className="demo-button" disabled={state === 'working'} onClick={save}>Save</button>
      <StatusLine state={state} onRetry={save} onHidden={() => setState('idle')} />
    </div>
  )
}

function Band({ theme }: { theme: string }) {
  return (
    <section className={theme} style={{ background: 'var(--background)', color: 'var(--foreground)', padding: '4px 16px 32px' }}>
      <div className="demo-cells">
        <Section head="1 Compact, inside a section">
          <div className="demo-card"><p style={{ margin: 0, padding: '14px 16px 0', fontWeight: 600 }}>This week</p><EmptyState size="compact" /></div>
        </Section>
        <Section head="2 Full">
          <div className="demo-card"><EmptyState icon={<Cal />} title="No meetings yet" line="A recording lands here once your machine archives it." /></div>
        </Section>
        <Section head="3 Full, with one action">
          <div className="demo-card"><EmptyState icon={<Pen />} title="Nothing written yet" line="A reflection is a few lines to your co-founder, kept here." action={{ label: 'Write a reflection', onClick: () => {} }} /></div>
        </Section>
        <Section head="4 No results: no icon">
          <div className="demo-card"><EmptyState kind="no-results" line="Try fewer words." /></div>
        </Section>
        <Section head="5 Long words wrap, still centred">
          <div className="demo-card"><EmptyState icon={<Cal />} title="No meetings with the advisory board yet this quarter" line="When a meeting with any of the four advisors is recorded and archived on your machine, it lands here with its notes and decisions." /></div>
        </Section>
        <Section head="6 Desktop pane">
          <div className="demo-card" style={{ minHeight: 280, display: 'grid', placeItems: 'center' }}><EmptyState size="pane" title="Nothing open" line="Pick a meeting on the left to see it here." /></div>
        </Section>
      </div>
      <div className="demo-cells">
        <Section head="Live: Save works, then fails, then works">
          <LiveSave />
        </Section>
        <Section head="7 Idle: nothing shows, the line keeps 44 px">
          <div style={{ outline: '1px dashed var(--border)' }}><StatusLine state="idle" /></div>
        </Section>
        <Section head="8 Working">
          <StatusLine state="working" />
        </Section>
        <Section head="9 Done (goes after 4 seconds)">
          <StatusLine state="done" />
        </Section>
        <Section head="10 Failed">
          <StatusLine state="failed" onRetry={() => {}} />
        </Section>
        <Section head="11 Failed, no connection">
          <StatusLine state="failed" offline onRetry={() => {}} />
        </Section>
        <Section head="12 Long line: Try again stays at the right">
          <StatusLine state="failed" text="That did not send. The album already holds the most photos it can, so remove one first." onRetry={() => {}} />
        </Section>
        <Section head="Sending, Sent.">
          <StatusLine state="working" words={{ working: 'Sending' }} />
          <StatusLine state="done" words={{ done: 'Sent.' }} />
        </Section>
      </div>
    </section>
  )
}

createRoot(document.getElementById('root')!).render(<><Band theme="theme-maison-dawn" /><Band theme="theme-maison-night" /></>)
