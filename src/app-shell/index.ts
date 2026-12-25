// @supersuit/components/app-shell: the page frame every app sits in. Import the styles once:
//   import '@supersuit/components/app-shell/styles.css'
export { AppShell, HomeColumns, ShellBody, defaultAppShellWords, type AppShellProps, type AppShellWords } from './app-shell.js'
export {
  sortTiles, tileLabel, tileMark, countText, MAX_COUNT, defaultTileWords,
  type ShellTile, type TileMark, type TileWords,
} from './tiles.js'
export { ShellSheet, SWIPE_CLOSE, type ShellSheetProps } from './sheet.js'
export { ShellContext, useShell, useDesktop, DESKTOP_QUERY, type ShellState } from '../page-header/shell-context.js'
