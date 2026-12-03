'use client'
// THE HOME SCREEN OF AN APP (spec approved 2026-12-02): a grid of tiles, each an icon (or a picture), a name and at
// most one count. It reads the app shell's tile list and the shell's own count rules and words (../app-shell/tiles),
// so the phone's home and the desktop's side menu never disagree. From 1024 px inside the app shell it is not drawn:
// the side menu holds the same tiles. Two sizes: regular (3 columns) and large (2 columns, for older relatives).
// The grid does not move tiles itself: a press held 500 ms, or a right-click, calls the app's onHold(tile).
import { useEffect, useRef, useState, type ElementType, type MouseEvent, type PointerEvent } from 'react'
import { ShellSheet } from '../app-shell/sheet.js'
import { defaultTileWords, sortTiles, tileLabel, tileMark, type ShellTile, type TileWords } from '../app-shell/tiles.js'
import { EmptyState } from '../empty-state/empty-state.js'
import { useDesktop, useShell } from '../page-header/shell-context.js'

export interface TileGridWords extends TileWords {
  more: string
  /** The More folder's name for a screen reader. */
  moreLabel: (n: number) => string
  emptyTitle: string
  emptyLine: string
}
export const defaultTileGridWords: TileGridWords = {
  ...defaultTileWords,
  more: 'More',
  moreLabel: (n) => `More, ${n} ${n === 1 ? 'tile' : 'tiles'}`,
  emptyTitle: 'Nothing here yet',
  emptyLine: 'No tiles are on for you. Ask the person who set up this app.',
}

/** A press held this long calls onHold. */
export const HOLD_MS = 500
/** A drift past this many pixels cancels the hold, so a scroll never opens it. */
export const HOLD_SLOP = 10
/** Skeleton tiles while the list has not arrived. */
export const SKELETON_TILES = 6

export interface TileGridProps {
  /** Names the grid's <nav>, the same name as the side menu's. */
  appName: string
  /** The home's tiles, in the home's order: the app shell's tile list. */
  tiles: ShellTile[]
  /** `regular` (default): 3 columns. `large`: 2 columns, bigger icons and names. */
  size?: 'regular' | 'large'
  /** The tile list has not arrived: six skeleton tiles in the same grid. */
  loading?: boolean
  /** A press held 500 ms or a right-click. The app draws its own sheet (Move up, Move to More ...). */
  onHold?: (tile: ShellTile) => void
  /** The link component, e.g. Next.js `Link`. Default `a`. */
  linkAs?: ElementType
  words?: Partial<TileGridWords>
  className?: string
}

function Picture({ picture }: { picture: NonNullable<ShellTile['picture']> }) {
  return typeof picture === 'string' ? <img src={picture} alt="" /> : <>{picture}</>
}

function useHold(onHold?: (t: ShellTile) => void) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const start = useRef<{ x: number; y: number } | null>(null)
  const held = useRef(false)
  const stop = () => { if (timer.current) clearTimeout(timer.current); timer.current = null; start.current = null }
  useEffect(() => stop, [])
  if (!onHold) return () => ({})
  return (t: ShellTile) => ({
    onPointerDown: (e: PointerEvent) => {
      held.current = false
      stop()
      start.current = { x: e.clientX, y: e.clientY }
      timer.current = setTimeout(() => { held.current = true; timer.current = null; onHold(t) }, HOLD_MS)
    },
    onPointerMove: (e: PointerEvent) => {
      const s = start.current
      if (s && Math.hypot(e.clientX - s.x, e.clientY - s.y) > HOLD_SLOP) stop()
    },
    onPointerUp: stop,
    onPointerCancel: stop,
    onPointerLeave: stop,
    onClick: (e: MouseEvent) => { if (held.current) { e.preventDefault(); held.current = false } },
    onContextMenu: (e: MouseEvent) => { e.preventDefault(); stop(); onHold(t) },
  })
}

function Tile({ t, Link, w, hold }: { t: ShellTile; Link: ElementType; w: TileGridWords; hold: ReturnType<typeof useHold> }) {
  const mark = tileMark(t)
  return (
    <li>
      <Link href={t.href} className="ss-tile" aria-label={tileLabel(t, w)} {...hold(t)}>
        <span className="ss-tile-square">
          {t.picture != null
            ? <Picture picture={t.picture} />
            : <span className="ss-tile-icon" aria-hidden="true">{t.icon}</span>}
          {mark?.kind === 'dot' && <span className="ss-tile-dot" aria-hidden="true" />}
          {mark && mark.kind !== 'dot' && <span className="ss-tile-count" data-waiting={mark.kind === 'filled' ? '' : undefined} aria-hidden="true">{mark.text}</span>}
        </span>
        <span className="ss-tile-name" aria-hidden="true">{t.name}</span>
      </Link>
    </li>
  )
}

export function TileGrid(p: TileGridProps) {
  const w = { ...defaultTileGridWords, ...p.words }
  const shell = useShell()
  const windowDesktop = useDesktop()
  const [open, setOpen] = useState(false)
  const hold = useHold(p.onHold)
  const Link = p.linkAs ?? 'a'
  // From 1024 px inside the app shell the side menu takes the grid's place. Outside the shell it draws at every width.
  if (shell.inShell && (shell.desktop || windowDesktop)) return null

  const cls = ['ss-tiles', p.className].filter(Boolean).join(' ')
  const size = p.size ?? 'regular'
  if (p.loading) {
    return (
      <div className={cls} data-size={size} aria-busy="true">
        <ul className="ss-tiles-list" aria-hidden="true">
          {Array.from({ length: SKELETON_TILES }, (_, i) => (
            <li key={i} className="ss-tile-skeleton"><span className="ss-tile-square" /><span className="ss-tile-bar" /></li>
          ))}
        </ul>
      </div>
    )
  }

  const { home, raised, folder } = sortTiles(p.tiles)
  const shown = [...home, ...raised]
  if (!shown.length && !folder.length) {
    return <div className={cls} data-size={size}><EmptyState title={w.emptyTitle} line={w.emptyLine} /></div>
  }
  return (
    <nav className={cls} data-size={size} aria-label={p.appName}>
      <ul className="ss-tiles-list">
        {shown.map((t) => <Tile key={t.id} t={t} Link={Link} w={w} hold={hold} />)}
        {folder.length > 0 && (
          <li>
            <button type="button" className="ss-tile" aria-haspopup="dialog" aria-expanded={open} aria-label={w.moreLabel(folder.length)} onClick={() => setOpen(true)}>
              <span className="ss-tile-square ss-tile-folder" aria-hidden="true">
                {folder.slice(0, 4).map((t) => <span key={t.id} className="ss-tile-mini">{t.icon}</span>)}
              </span>
              <span className="ss-tile-name" aria-hidden="true">{w.more}</span>
            </button>
          </li>
        )}
      </ul>
      <ShellSheet open={open} title={w.more} onClose={() => setOpen(false)}>
        <div className="ss-tiles" data-size={size}>
          <ul className="ss-tiles-list">{folder.map((t) => <Tile key={t.id} t={t} Link={Link} w={w} hold={hold} />)}</ul>
        </div>
      </ShellSheet>
    </nav>
  )
}

export type { ShellTile }
