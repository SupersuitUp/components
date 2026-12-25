// The Notifications page, live: `npx vite demo/notice-list`. Below 1024 px: the phone page (the opt-in card, Today,
// Earlier, Show older). From 1024 px: the app shell's list beside the open item. `?theme=night` for Maison Night,
// `?empty` for no notices, `?optin=install|ask|denied|on` for the card.
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import '../../src/app-shell/styles.css'
import '../../src/page-header/styles.css'
import '../../src/row/styles.css'
import '../../src/face/styles.css'
import '../../src/empty-state/styles.css'
import '../../src/bell/styles.css'
import '../../src/notice-list/styles.css'
import '../../src/push-opt-in/styles.css'
import { AppShell, useDesktop } from '../../src/app-shell/index.js'
import { PageHeader } from '../../src/page-header/index.js'
import { NoticeList, type NoticeRow } from '../../src/notice-list/index.js'
import { PushOptIn, type PushState } from '../../src/push-opt-in/index.js'
import { earlier as earlier0, Gear, notificationsTile, themes, tiles, today as today0 } from '../shared-notices.tsx'

const q = themes()

function Demo() {
  const desktop = useDesktop()
  const [today, setToday] = useState(q.has('empty') ? [] : today0.map((r) => (desktop && r.id === 't2' ? { ...r, unread: false } : r)))
  const [earlier, setEarlier] = useState(q.has('empty') ? [] : earlier0)
  const [older, setOlder] = useState(!q.has('empty'))
  const [optin, setOptin] = useState<PushState>((q.get('optin') as PushState) ?? 'ask')
  const [open, setOpen] = useState<string | null>(desktop ? 't2' : null)
  const read = (id: string) => { const f = (r: NoticeRow) => (r.id === id ? { ...r, unread: false } : r); setToday((t) => t.map(f)); setEarlier((e) => e.map(f)) }
  const item = [...today, ...earlier].find((r) => r.id === open)
  const unread = [...today, ...earlier].filter((r) => r.unread).length
  const list = <>
    <PushOptIn state={optin} appName="Day Ones" onTurnOn={() => setOptin('on')} onNotNow={() => setOptin('later')} />
    <NoticeList groups={{ today, earlier }} selected={desktop ? open ?? undefined : undefined}
      onOpen={(r) => { read(r.id); if (desktop) setOpen(r.id) }}
      onMarkAll={() => { setToday((t) => t.map((r) => ({ ...r, unread: false }))); setEarlier((e) => e.map((r) => ({ ...r, unread: false }))) }}
      hasOlder={older} onShowOlder={() => setOlder(false)} />
  </>
  return (
    <AppShell appName="Day Ones" tiles={tiles} extra={[{ ...notificationsTile, count: unread }]} current="notifications" person={{ name: 'Ana Ruiz', initials: 'AR' }}
      layout="list-detail" thing="notification" listLabel="Notifications"
      listHeader={<PageHeader title="Notifications" pane="list" back={{ href: '#', label: 'Day Ones' }} actions={[{ label: 'Notification settings', icon: <Gear />, href: '#settings' }]} />}
      list={list}
      detailKey={desktop ? open ?? undefined : undefined} detailLabel={item ? 'Moment' : undefined}
      detailHeader={desktop && item && <PageHeader title={item.id === 't2' ? 'Cal’s simulation' : 'Your moment'} pane="detail" back={{ href: '#', label: 'Notifications' }} />}
      detail={desktop && item ? <div style={{ maxWidth: '44rem' }}>
        <div style={{ height: 260, borderRadius: 16, background: 'linear-gradient(135deg, var(--muted), var(--border))', display: 'grid', placeItems: 'center', color: 'var(--muted-foreground)' }}>The thing the notice is about opens here</div>
        <p>{item.detail}. Opening it marked the row read.</p>
      </div> : undefined} />
  )
}

createRoot(document.getElementById('root')!).render(<Demo />)
