// ONE TILE LIST, TWO DRAWINGS. The app shell's side menu (from 1024 px) and the tile grid (the phone's home) both
// read this list and these rules, so the phone and the desktop never disagree about a count:
// - a count is a number, never a word; 0 draws nothing;
// - filled when something waits on this person (`waiting`), outlined when it is a plain total;
// - over 99 it reads "99+", and the screen reader still hears the real number;
// - "new" with no number is a dot (a count wins over it);
// - the name a screen reader hears is "{Name}, {n} waiting", "{Name}, {n}" or "{Name}, new";
// - a tile that is off is not drawn; a More-folder tile moves out of the folder while it waits or is new (the dot;
//   changed 2026-12-03, found moving the Us template).
import type { ReactNode } from 'react'

export interface ShellTile {
  id: string
  name: string
  href: string
  /** A line icon: 20 px in the side menu, 34 px in the tile grid. */
  icon: ReactNode
  /** The side menu's own icon, when the grid's (a painted picture, say) would not read at 20 px. Default: `icon`.
   *  Added 2026-12-03 (found moving the First Years template). */
  menuIcon?: ReactNode
  /** A picture that fills the tile grid's square instead of the icon (a URL or an element). The side menu keeps the icon. */
  picture?: string | ReactNode
  /** A number, never a word from inside the tile. */
  count?: number
  /** The count is something waiting on this person (filled); else it is a plain total (outlined). */
  waiting?: boolean
  /** Something is new and a number would mean nothing: a dot. A count wins over it. */
  new?: boolean
  /** A tile from the More folder. In the side menu it shows under the separator only while it waits or is new; in the
   *  grid it sits in the folder, and moves out onto the home while it waits or is new. */
  folder?: 'more'
  /** Off for this person: drawn nowhere. */
  off?: boolean
}

/** The words a count is read with. */
export interface TileWords {
  waiting: (n: number) => string
  new: string
}
export const defaultTileWords: TileWords = { waiting: (n) => `${n} waiting`, new: 'new' }

/** The most a count shows before it reads "{MAX_COUNT}+". */
export const MAX_COUNT = 99
export const countText = (n: number): string => (n > MAX_COUNT ? `${MAX_COUNT}+` : String(n))

export type TileMark = { kind: 'filled' | 'outlined'; n: number; text: string } | { kind: 'dot' } | null

/** What sits at a tile's corner: a filled or outlined count, a dot, or nothing. */
export function tileMark(t: ShellTile): TileMark {
  const n = t.count
  if (typeof n === 'number' && n > 0) return { kind: t.waiting ? 'filled' : 'outlined', n, text: countText(n) }
  return t.new ? { kind: 'dot' } : null
}

/** The tile's name for a screen reader, its count read once. */
export function tileLabel(t: ShellTile, w: TileWords = defaultTileWords): string {
  const m = tileMark(t)
  if (!m) return t.name
  if (m.kind === 'dot') return `${t.name}, ${w.new}`
  return `${t.name}, ${m.kind === 'filled' ? w.waiting(m.n) : String(m.n)}`
}

/** A folder tile comes out of the folder for a filled count or for the dot; a plain total (outlined) leaves it in. */
const callsOut = (t: ShellTile) => { const m = tileMark(t); return m?.kind === 'filled' || m?.kind === 'dot' }

/** The tiles that are on, split: the home's own, the folder's that wait or are new (raised out of it), and the
 *  folder's rest. */
export function sortTiles(tiles: ShellTile[]): { home: ShellTile[]; raised: ShellTile[]; folder: ShellTile[] } {
  const on = tiles.filter((t) => !t.off)
  return {
    home: on.filter((t) => t.folder !== 'more'),
    raised: on.filter((t) => t.folder === 'more' && callsOut(t)),
    folder: on.filter((t) => t.folder === 'more' && !callsOut(t)),
  }
}
