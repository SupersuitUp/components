// @supersuit/components/loading: what a screen shows while it waits, six pieces in one part (spec approved 2026-12-03).
// Import the styles once; add page-loader.css only when the app draws a page loader:
//   import '@supersuit/components/loading/styles.css'
//   import '@supersuit/components/loading/page-loader.css'
export * from './timing.js'
export * from './words.js'
export { useLoadWait, WaitWords, SavedCopyNote, type LoadFailure, type UseLoadWaitOptions, type WaitWordsProps, type SavedCopyNoteProps } from './wait.js'
export { PageLoader, LoaderLine, DRAWINGS, SHEET_LINES, INK_LINES, type Drawing, type PageLoaderProps, type LoaderLineProps } from './page-loader.js'
export { SkeletonRows, type SkeletonRowsProps } from './skeleton-rows.js'
export { BusyButton, type BusyButtonProps } from './busy-button.js'
export { StepProgress, type StepProgressProps } from './step-progress.js'
export { WorkingIndicator, WorkingLiveRegion, workingWords, type WorkingState, type WorkingIndicatorProps, type WorkingLiveRegionProps } from './working.js'
