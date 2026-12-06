// The push opt-in's three cards, live: `npx vite demo/push-opt-in`. `?theme=night` for Maison Night, `?sheet` to open
// the Home Screen steps (a sheet on a phone, a centred dialog from 1024 px).
import { useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import '../../src/app-shell/styles.css'
import '../../src/page-header/styles.css'
import '../../src/push-opt-in/styles.css'
import { AppShell } from '../../src/app-shell/index.js'
import { PageHeader } from '../../src/page-header/index.js'
import { PushOptIn } from '../../src/push-opt-in/index.js'
import { notificationsTile, themes, tiles } from '../shared-notices.tsx'

const q = themes()
const L = ({ children }: { children: string }) => <p style={{ margin: '18px 16px 6px', fontSize: 12, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--muted-foreground)' }}>{children}</p>

function Demo() {
  useEffect(() => { if (q.has('sheet')) (document.querySelector('.ss-optin .ss-optin-btn') as HTMLButtonElement | null)?.click() }, [])
  const noop = () => {}
  return (
    <AppShell appName="Day Ones" tiles={tiles} extra={[notificationsTile]} current="notifications" person={{ name: 'Ana Ruiz', initials: 'AR' }}>
      <PageHeader title="Notifications" back={{ href: '#', label: 'Day Ones' }} />
      <L>install: not on the Home Screen</L>
      <PushOptIn state="install" appName="Day Ones" onTurnOn={noop} onNotNow={noop} />
      <L>ask: ready to ask</L>
      <PushOptIn state="ask" appName="Day Ones" onTurnOn={noop} onNotNow={noop} />
      <L>denied: turned off in Settings</L>
      <PushOptIn state="denied" appName="Day Ones" onTurnOn={noop} onNotNow={noop} />
      <L>on and later: nothing is drawn</L>
      <PushOptIn state="on" appName="Day Ones" onTurnOn={noop} onNotNow={noop} />
    </AppShell>
  )
}

createRoot(document.getElementById('root')!).render(<Demo />)
