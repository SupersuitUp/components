// The floating Back over a long screen (found 2026-12-04 on a phone: the bare pill sat on the People page's "Funnel"
// rows). Scroll down past the row, then up a little: the bar with Back slides in and the content passes under it.
// `npx vite demo/page-header`, then open /scrolled.html. `?theme=night` for Maison Night.
import { createRoot } from 'react-dom/client'
import '../../src/page-header/styles.css'
import { compileTheme } from '../../src/theme/compile.ts'
import dawn from '../../themes/maison-dawn.theme.json'
import night from '../../themes/maison-night.theme.json'
import { PageHeader, type BackRevealRule } from '../../src/page-header/index.js'

const style = document.createElement('style')
style.textContent = compileTheme(dawn as never).css + compileTheme(night as never).css
document.head.appendChild(style)

// A stand-in for @supersuit/home-screen-app's rule: shown once past 100 px and then scrolling up.
type S = { y: number; shown: boolean }
const reveal: BackRevealRule<S> = {
  backRevealAt: (y) => ({ y, shown: false }),
  backReveal: (prev, y) => ({ y, shown: y > 100 && y < prev.y ? true : y > prev.y ? false : prev.shown }),
}
const theme = new URLSearchParams(location.search).get('theme') === 'night' ? 'theme-maison-night' : 'theme-maison-dawn'
document.body.className = theme
document.body.style.background = 'var(--background)'
const section = (name: string, i: number) => (
  <section key={i} style={{ padding: '0 16px' }}>
    <h3 style={{ margin: '20px 0 8px', fontSize: 13, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--muted-foreground)' }}>{name}</h3>
    {['Entered Activated in Onboarding', 'Sent the welcome note', 'Replied by text', 'Joined the call'].map((t, j) => (
      <div key={j} style={{ padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
        <div style={{ fontSize: 16 }}>{t}</div><div style={{ fontSize: 13, color: 'var(--muted-foreground)' }}>Dec {j + 1}, 2026</div>
      </div>
    ))}
  </section>
)
createRoot(document.getElementById('root')!).render(
  <div className={theme} style={{ color: 'var(--foreground)', minHeight: '100vh' }}>
    <PageHeader title="Ada Lovelace" pane="detail" back={{ href: '#', label: 'People' }} backReveal={reveal} />
    {['Funnel', 'Messages', 'Meetings', 'Notes', 'Funnel history', 'Calls', 'Expenses', 'Links'].map(section)}
  </div>,
)
