// Notification settings, live: `npx vite demo/notice-settings`. `?theme=night` for Maison Night,
// `?phone=install|ask|denied|on` for This phone, `?refused` for a refused phone.
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import '../../src/app-shell/styles.css'
import '../../src/page-header/styles.css'
import '../../src/push-opt-in/styles.css'
import '../../src/notice-settings/styles.css'
import { AppShell } from '../../src/app-shell/index.js'
import { PageHeader } from '../../src/page-header/index.js'
import { NoticeSettings, type NoticeKindSetting, type PushState } from '../../src/notice-settings/index.js'
import { notificationsTile, themes, tiles } from '../shared-notices.tsx'

const q = themes()
const start: NoticeKindSetting[] = [
  { id: 'replies', name: 'Replies and messages to you', detail: 'When someone writes back to something of yours', value: 'buzz' },
  { id: 'moments', name: 'New moments', detail: 'When someone shares a moment', value: 'bell' },
  { id: 'reactions', name: 'Reactions', detail: 'Hearts and emoji on your things', value: 'bell' },
  { id: 'simulations', name: 'Simulations', detail: 'A new simulation, or a reply to yours', value: 'buzz' },
  { id: 'joined', name: 'Someone joined', detail: 'The first time a new member opens the app', value: 'bell' },
  { id: 'inspo', name: 'Inspo', detail: 'Saves to the shared board', value: 'off' },
]

function Demo() {
  const [phone, setPhone] = useState<PushState>((q.get('phone') as PushState) ?? 'ask')
  const [kinds, setKinds] = useState(start)
  const [quiet, setQuiet] = useState({ on: true, from: '22:00', to: '07:00' })
  return (
    <AppShell appName="Day Ones" tiles={tiles} extra={[notificationsTile]} current="notifications" person={{ name: 'Ana Ruiz', initials: 'AR' }}>
      <PageHeader title="Notification settings" back={{ href: '#', label: 'Notifications' }} deep />
      <NoticeSettings appName="Day Ones"
        phone={{ state: phone, onTurnOn: () => setPhone('on'), onTest: () => {}, refused: q.has('refused') ? 'This phone is already set up for another member' : undefined }}
        kinds={kinds} onKind={(id, value) => setKinds((ks) => ks.map((k) => (k.id === id ? { ...k, value } : k)))}
        quiet={{ ...quiet, onToggle: (on) => setQuiet((s) => ({ ...s, on })), onChange: (from, to) => setQuiet((s) => ({ ...s, from, to })) }} />
    </AppShell>
  )
}

createRoot(document.getElementById('root')!).render(<Demo />)
