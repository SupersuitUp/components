// Every tile-grid state, live, in Maison Dawn and Maison Night: `npx vite demo/tile-grid`. The grid is drawn outside
// the app shell, so it shows at every width (at most 26rem). Tab through a grid for the focus ring; hold a tile 500 ms
// or right-click it to see onHold; tap More to open the folder's sheet (a dialog from 1024 px).
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import '../../src/tile-grid/styles.css'
import '../../src/empty-state/styles.css'
import '../../src/app-shell/styles.css'
import { compileTheme } from '../../src/theme/compile.ts'
import dawn from '../../themes/maison-dawn.theme.json'
import night from '../../themes/maison-night.theme.json'
import { TileGrid, type ShellTile } from '../../src/tile-grid/index.js'

const style = document.createElement('style')
style.textContent = compileTheme(dawn as never).css + compileTheme(night as never).css
  + '.demo-cells { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 440px), 1fr)); gap: 8px 24px; }'
  + '.demo-cell { min-width: 0; padding-bottom: 20px; }'
document.head.appendChild(style)

const I = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
const icon = {
  expenses: <I d="M12 3v18M7 8h7a3 3 0 0 1 0 6H8" />,
  agenda: <I d="M4 6h16M4 12h16M4 18h10" />,
  meetings: <I d="M5 5h14v14H5zM5 10h14" />,
  signals: <I d="M4 18 10 12l4 4 6-8" />,
  journey: <I d="M4 20 12 4l8 16" />,
  photos: <I d="M3 5h18v14H3zM21 16l-5-5-8 8" />,
  people: <I d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M17 11a3 3 0 1 0 0-6M22 21a6 6 0 0 0-4-5.6" />,
  books: <I d="M4 4h6v16H4zM10 4h4v16h-4zM15 5l4-1 3 15-4 1z" />,
  inbox: <I d="M3 13l3-8h12l3 8v6H3zM3 13h5l1 2h6l1-2h5" />,
}
// A picture tile: an element that fills the square (a painted picture in Us). It still gives an icon for the side menu.
const Painting = ({ a, b }: { a: string; b: string }) => {
  const id = `paint-${a.slice(1)}-${b.slice(1)}`
  return (
  <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ width: '100%', height: '100%', display: 'block' }} aria-hidden="true">
    <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient></defs>
    <rect width="100" height="100" fill={`url(#${id})`} />
    <circle cx="70" cy="32" r="12" fill="#fff" opacity=".55" />
    <path d="M0 78 30 52l22 18 18-12 30 24v18H0z" fill="#000" opacity=".18" />
  </svg>
  )
}

const counts: ShellTile[] = [
  { id: 'meetings', name: 'Meetings', href: '#meetings', icon: icon.meetings },
  { id: 'expenses', name: 'Expenses', href: '#expenses', icon: icon.expenses, count: 2, waiting: true },
  { id: 'agenda', name: 'Agenda', href: '#agenda', icon: icon.agenda, count: 4 },
  { id: 'inbox', name: 'Inbox', href: '#inbox', icon: icon.inbox, count: 240, waiting: true },
  { id: 'photos', name: 'Photos', href: '#photos', icon: icon.photos, new: true },
  { id: 'long', name: 'Quarterly planning with the advisors', href: '#long', icon: icon.books },
]
const withFolder: ShellTile[] = [
  { id: 'meetings', name: 'Meetings', href: '#meetings', icon: icon.meetings },
  { id: 'expenses', name: 'Expenses', href: '#expenses', icon: icon.expenses, count: 2, waiting: true },
  { id: 'agenda', name: 'Agenda', href: '#agenda', icon: icon.agenda, count: 4 },
  { id: 'off', name: 'Off for this person', href: '#off', icon: icon.books, off: true },
  { id: 'journey', name: 'Journey', href: '#journey', icon: icon.journey, folder: 'more', count: 1, waiting: true },
  { id: 'people', name: 'People', href: '#people', icon: icon.people, folder: 'more', new: true },
  { id: 'signals', name: 'Signals', href: '#signals', icon: icon.signals, folder: 'more', count: 7 },
  { id: 'books', name: 'Books', href: '#books', icon: icon.books, folder: 'more' },
  { id: 'photos', name: 'Photos', href: '#photos', icon: icon.photos, folder: 'more' },
]
const large: ShellTile[] = [
  { id: 'photos', name: 'Photos', href: '#photos', icon: icon.photos, count: 3, waiting: true },
  { id: 'people', name: 'Family', href: '#people', icon: icon.people },
  { id: 'journey', name: 'Our story', href: '#journey', icon: icon.journey, new: true },
  { id: 'agenda', name: 'Agenda', href: '#agenda', icon: icon.agenda, count: 12 },
]
const pictures: ShellTile[] = [
  { id: 'moments', name: 'Moments', href: '#moments', icon: icon.photos, picture: <Painting a="#c98b5a" b="#22324a" />, count: 2, waiting: true },
  { id: 'letters', name: 'Letters', href: '#letters', icon: icon.inbox, picture: <Painting a="#a8834f" b="#3b5a4a" />, new: true },
  { id: 'places', name: 'Places', href: '#places', icon: icon.journey, picture: <Painting a="#7f9cb8" b="#2b3b50" /> },
]

const H = ({ children }: { children: string }) => <p style={{ margin: '18px 0 0', padding: '0 20px', fontWeight: 600, fontSize: 14 }}>{children}</p>

function Held({ tiles, size }: { tiles: ShellTile[]; size?: 'regular' | 'large' }) {
  const [held, setHeld] = useState<string | null>(null)
  return (
    <>
      <TileGrid appName="Cofounders" tiles={tiles} size={size} onHold={(t) => setHeld(t.name)} />
      <p aria-live="polite" style={{ margin: '10px 20px 0', minHeight: 20, fontSize: 13, color: 'var(--muted-foreground)', textAlign: 'center' }}>
        {held ? `onHold: ${held}` : 'Hold a tile 500 ms, or right-click it'}
      </p>
    </>
  )
}

function Band({ theme }: { theme: string }) {
  return (
    <section className={theme} style={{ background: 'var(--background)', color: 'var(--foreground)', padding: '8px 16px 32px' }}>
      <div className="demo-cells">
        <div className="demo-cell"><H>1 to 6: default, filled 2, outlined 4, 99+, new dot, long name</H><Held tiles={counts} /></div>
        <div className="demo-cell"><H>9 The More folder: a waiting tile and a new one come out of it; the off tile is not drawn</H><Held tiles={withFolder} /></div>
        <div className="demo-cell"><H>10 Loading: six skeleton tiles in the same grid</H><TileGrid appName="Cofounders" tiles={[]} loading /></div>
        <div className="demo-cell"><H>11 No tiles: the empty state</H><TileGrid appName="Cofounders" tiles={[{ ...counts[0], off: true }]} /></div>
        <div className="demo-cell"><H>12 Large: 2 columns, 46 px icons, 20 px names</H><Held tiles={large} size="large" /></div>
        <div className="demo-cell"><H>A picture fills the square (open question 4)</H><Held tiles={pictures} /></div>
      </div>
    </section>
  )
}

createRoot(document.getElementById('root')!).render(<><Band theme="theme-maison-dawn" /><Band theme="theme-maison-night" /></>)
