// The bell, live: `npx vite demo/bell`. It sits in the page header's bell slot, on a phone and in the app shell on a
// desktop, and every count state is drawn below in both Maison themes. `?theme=night` for Maison Night.
import { createRoot } from 'react-dom/client'
import '../../src/app-shell/styles.css'
import '../../src/page-header/styles.css'
import '../../src/bell/styles.css'
import { AppShell } from '../../src/app-shell/index.js'
import { PageHeader } from '../../src/page-header/index.js'
import { Bell } from '../../src/bell/index.js'
import { I, themes, tiles } from '../shared-notices.tsx'

themes()

function States({ theme }: { theme: string }) {
  return (
    <section className={theme} style={{ background: 'var(--background)', color: 'var(--foreground)', padding: '16px', borderRadius: 16, margin: '12px 16px' }}>
      <p style={{ margin: '0 0 8px', fontWeight: 600 }}>{theme === 'theme-maison-night' ? 'Maison Night' : 'Maison Dawn'}</p>
      <div style={{ display: 'flex', gap: 24, alignItems: 'center', flexWrap: 'wrap' }}>
        {[0, 4, 12, 140].map((n) => (
          <div key={n} style={{ textAlign: 'center', fontSize: 13 }}>
            <Bell count={n} href="#notifications" />
            <div>{n === 0 ? 'nothing unread' : n > 99 ? `${n} (99+)` : `${n} unread`}</div>
          </div>
        ))}
        <div style={{ textAlign: 'center', fontSize: 13 }}><Bell count={2} onOpen={() => {}} /><div>a button</div></div>
      </div>
    </section>
  )
}

createRoot(document.getElementById('root')!).render(
  <AppShell appName="Day Ones" tiles={tiles} current="cowitness" person={{ name: 'Ana Ruiz', initials: 'AR' }}>
    <PageHeader title="Co-witness" back={{ href: '#', label: 'Day Ones' }}
      bell={<Bell count={4} href="#notifications" />}
      actions={[{ label: 'Share a moment', icon: <I d="M12 5v14M5 12h14" /> }]} />
    <p style={{ margin: '0 16px 8px' }}>The bell sits first among the screen's buttons, before the actions and More. It stays a round button on a desktop.</p>
    <States theme="theme-maison-dawn" />
    <States theme="theme-maison-night" />
  </AppShell>,
)
