// The app shell with all four parts, live: `npx vite demo/app-shell`. Narrow the window below 1024 px for the phone
// column; widen it for the side menu and list beside detail. `?theme=night` for Maison Night, `?open=` (empty) for
// nothing open, `?sheet` to open the sheet (a dialog on a desktop).
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import '../../src/app-shell/styles.css'
import '../../src/page-header/styles.css'
import '../../src/row/styles.css'
import '../../src/choice-chips/styles.css'
import { compileTheme } from '../../src/theme/compile.ts'
import dawn from '../../themes/maison-dawn.theme.json'
import night from '../../themes/maison-night.theme.json'
import { AppShell, ShellSheet, type ShellTile } from '../../src/app-shell/index.js'
import { PageHeader } from '../../src/page-header/index.js'
import { Row, RowList } from '../../src/row/index.js'
import { ChoiceChips } from '../../src/choice-chips/index.js'

const style = document.createElement('style')
style.textContent = compileTheme(dawn as never).css + compileTheme(night as never).css
document.head.appendChild(style)
const q = new URLSearchParams(location.search)
document.body.className = q.get('theme') === 'night' ? 'theme-maison-night' : 'theme-maison-dawn'

const I = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
const tiles: ShellTile[] = [
  { id: 'waiting', name: 'Waiting on you', href: '#', icon: <I d="M4 6h16M4 12h16M4 18h10" />, count: 3, waiting: true },
  { id: 'meetings', name: 'Meetings', href: '#', icon: <I d="M5 5h14v14H5zM5 10h14" />, count: 12 },
  { id: 'expenses', name: 'Expenses', href: '#', icon: <I d="M12 3v18M7 8h7a3 3 0 0 1 0 6H8" /> },
  { id: 'signals', name: 'Signals', href: '#', icon: <I d="M4 18 10 12l4 4 6-8" /> },
  { id: 'journey', name: 'Journey', href: '#', icon: <I d="M4 20 12 4l8 16" />, folder: 'more', count: 1, waiting: true },
]
const meetings = [
  { id: '1', title: 'Weekly sync', second: 'Ada and Bo, 45 minutes', time: 'Tue', initials: 'AB' },
  { id: '2', title: 'Hiring plan', second: 'Bo, 30 minutes', time: 'Mon', initials: 'BO', unread: true },
  { id: '3', title: 'Board prep', second: 'Ada, 1 hour', time: 'Nov 28', initials: 'AD' },
]

function Demo() {
  const [open, setOpen] = useState<string | null>(q.has('open') ? (q.get('open') || null) : '1')
  const [sheet, setSheet] = useState(q.has('sheet'))
  const [kind, setKind] = useState<string | null>('meals')
  const item = meetings.find((m) => m.id === open)
  return (
    <AppShell appName="Cofounders" tiles={tiles} current="meetings" extra={[{ id: 'search', name: 'Search', href: '#', icon: <I d="M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14zM20 20l-4-4" /> }]}
      person={{ name: 'Ada Lovelace', initials: 'AL' }} layout="list-detail" thing="meeting" listLabel="Meetings"
      listHeader={<PageHeader title="Meetings" pane="list" back={{ href: '#', label: 'Home' }} actions={[{ label: 'New meeting', icon: <I d="M12 5v14M5 12h14" />, onClick: () => setSheet(true) }]} />}
      list={<RowList look="pane">{meetings.map((m) => (
        <Row key={m.id} title={m.title} second={m.second} lead={{ initials: m.initials }} end={{ time: m.time }} unread={m.unread}
          selected={m.id === open} onClick={() => setOpen(m.id)} />
      ))}</RowList>}
      detailKey={open ?? undefined} detailLabel={item?.title}
      detailHeader={item && <PageHeader title={item.title} pane="detail" back={{ href: '#', label: 'Meetings' }} />}
      detail={item && <>
        <p>{item.second}. Notes from the call, the decisions and who does what next.</p>
        <ChoiceChips mode="one" label="Kind" required options={[{ value: 'meals', label: 'Check-in' }, { value: 'b', label: 'Decision' }, { value: 'c', label: 'Planning' }]} value={kind} onChange={setKind} />
      </>}>
      <ShellSheet open={sheet} title="New meeting" onClose={() => setSheet(false)}>
        <ChoiceChips mode="several" label="Who" optional options={[{ value: 'ada', label: 'Ada' }, { value: 'bo', label: 'Bo' }]} value={['ada']} onChange={() => {}} />
        <p style={{ margin: '16px 0 0' }}>A sheet on a phone, a centred dialog from 1024 px.</p>
      </ShellSheet>
    </AppShell>
  )
}

createRoot(document.getElementById('root')!).render(<Demo />)
