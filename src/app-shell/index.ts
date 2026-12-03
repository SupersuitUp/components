// @supersuit/components/app-shell: the page frame every app sits in. Import the styles once:
//   import '@supersuit/components/app-shell/styles.css'
export { AppShell, HomeColumns, defaultAppShellWords, type AppShellProps, type AppShellWords, type ShellTile } from './app-shell.js'
export { ShellSheet, SWIPE_CLOSE, type ShellSheetProps } from './sheet.js'
export { ShellContext, useShell, useDesktop, DESKTOP_QUERY, type ShellState } from '../page-header/shell-context.js'
