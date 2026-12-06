// What the four notice demos share: the Maison themes, a Day Ones app shell's tiles, and sample notices. Made-up
// names and sample content.
import type { ReactNode } from 'react'
import { compileTheme } from '../src/theme/compile.ts'
import dawn from '../themes/maison-dawn.theme.json'
import night from '../themes/maison-night.theme.json'
import type { ShellTile } from '../src/app-shell/index.js'
import type { NoticeRow } from '../src/notice-list/index.js'

export function themes() {
  const style = document.createElement('style')
  style.textContent = compileTheme(dawn as never).css + compileTheme(night as never).css
  document.head.appendChild(style)
  const q = new URLSearchParams(location.search)
  document.body.className = q.get('theme') === 'night' ? 'theme-maison-night' : 'theme-maison-dawn'
  return q
}

export const I = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
export const Gear = () => <I d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.8 1.2V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0-1.2-2.9H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 2.9-1.2V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />

export const tiles: ShellTile[] = [
  { id: 'cowitness', name: 'Co-witness', href: '#', icon: <I d="M4 7h3l2-2h6l2 2h3v12H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" />, count: 2, waiting: true },
  { id: 'simulations', name: 'Simulations', href: '#', icon: <I d="M4 5h16v12H4zM8 21h8M12 17v4" /> },
  { id: 'inspo', name: 'Inspo', href: '#', icon: <I d="M12 3l2.5 5 5.5.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9 5.5-.8z" />, count: 1 },
]
export const notificationsTile: ShellTile = { id: 'notifications', name: 'Notifications', href: '#', icon: <I d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0" />, count: 4, waiting: true }

const T = ({ c }: { c: string }): ReactNode => <span aria-hidden="true">{c}</span>
export const today: NoticeRow[] = [
  { id: 't1', avatar: { initials: 'AN' }, tileIcon: <T c="📷" />, sentence: <><b>Ana</b> and <b>2 others</b> replied to your moment</>, detail: 'Open to read their replies', forYou: true, when: '12m', unread: true },
  { id: 't2', avatar: { initials: 'CA' }, tileIcon: <T c="🎬" />, sentence: <><b>Cal</b> shared a simulation</>, detail: '14 turns, 6 minutes to watch', when: '1h', unread: true },
  { id: 't3', avatar: { initials: 'DE' }, tileIcon: <T c="👋" />, sentence: <><b>Dee</b> joined Day Ones</>, detail: 'Say hello on their first moment', when: '3h', unread: true },
  { id: 't4', avatar: { initials: 'EL' }, tileIcon: <T c="📌" />, sentence: <><b>Eli</b> saved 3 things to Inspo</>, detail: 'Open to see them', when: '5h', unread: true },
]
export const earlier: NoticeRow[] = [
  { id: 'e1', avatar: { initials: 'AN' }, tileIcon: <T c="❤️" />, sentence: <><b>Ana</b> and <b>4 others</b> loved your moment</>, detail: 'On your moment from Thursday', when: 'Thu', unread: false },
  { id: 'e2', avatar: { initials: 'CA' }, tileIcon: <T c="🎬" />, sentence: <><b>Cal</b> replied to your simulation</>, detail: 'Open to read it', when: 'Wed', unread: false },
  { id: 'e3', avatar: { initials: 'BO' }, tileIcon: <T c="🗂" />, sentence: <><b>Bo</b> shared a board</>, detail: 'From a tile this app no longer has', when: 'Mon', unread: false },
]
