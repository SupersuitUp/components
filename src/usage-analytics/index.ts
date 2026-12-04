// @supersuit/components/usage-analytics: deep, first-party usage analytics, on in every app built on the library.
// What each signed-in member opened, for how long, and which controls they used, on which device and when, kept in the
// app's own database and read back on its Analytics screen. Never what anyone typed. No React here, so a route handler,
// a command line and a test all import it.
//
//   // the door (app/api/usage/route.ts)
//   import { createUsageIngest, firestoreUsageStore } from '@supersuit/components/usage-analytics'
//   export const POST = createUsageIngest({ store: firestoreUsageStore(db, 'usage_events'), identify })
//   // the tracker, once in the signed-in layout
//   import { UsageTracker } from '@supersuit/components/usage-analytics/tracker'
//   <UsageTracker endpoint="/api/usage" />
//   // the Analytics screen, for admins
//   import { UsageReport, UsageNotice } from '@supersuit/components/usage-analytics/report'
//   <UsageReport summary={summarizeUsage(await store.read({ since }), { tiles, members })} />
//   // the owners' controls: recording off and on, and delete everything (controls.ts)
//   export const POST = createUsageControl({ store, settings, authorize: adminOnly, back: '/analytics' })
//   // the check every app runs in its own living:check
//   npx supersuit-usage-analytics-check
export {
  USAGE_KINDS, USAGE_DEVICES, USAGE_NOTICE, MAX_PATH, MAX_ACTION, MAX_LEAVE_MS, MAX_BATCH,
  cleanPath, cleanAction, cleanEvent, tileOfPath, deviceOf,
  type UsageKind, type UsageDevice, type UsageEventIn, type UsageEvent, type Who,
} from './events.js'
export {
  summarizeUsage, formatDuration,
  type UsageSummary, type SummarizeOptions, type SummaryTile, type SummaryMember,
  type MemberUsage, type TileUsage, type PageUsage, type ActionUsage, type DayUsage,
} from './summarize.js'
export {
  createUsageIngest, firestoreUsageStore, memoryUsageStore, USAGE_KEEP_DAYS, DEFAULT_READ_LIMIT,
  type UsageStore, type IngestOptions, type FirestoreLike,
} from './server.js'
export {
  rankTiles, needsRanking, mostUsedRow, resolveMostUsed, setPinned, staleTiles, firestoreMostUsedStore, memoryMostUsedStore,
  MOST_USED_DAYS, MOST_USED_REFRESH_DAYS, MOST_USED_LIMIT, STALE_DAYS,
  type MostUsedRecord, type MostUsedStore, type MostUsedOptions, type FirestoreDocsLike,
} from './most-used.js'
export {
  createUsageControl, memoryUsageSettings, firestoreUsageSettings,
  type UsageSettings, type UsageSettingsRecord, type ControlOptions, type FirestoreDocLike,
} from './controls.js'
