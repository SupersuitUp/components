// @supersuit/components/usage-analytics/check: refuses an app built without its usage analytics, so they can never be
// silently missing. Every app's own check runs it (`supersuit-usage-analytics-check` in `living:check`), and a template's
// test can call `checkUsageAnalytics` directly. It reads the app's source, never runs it, and asks for four things:
//   1. the tracker, mounted (`<UsageTracker`) from `@supersuit/components/usage-analytics/tracker`, never switched off
//      with a bare `disabled`;
//   2. the door the tracker posts to, built with `createUsageIngest`;
//   3. the Analytics screen, rendering `UsageReport`;
//   5. a home ordered by each person's own use: `resolveMostUsed` called from the app's own source (pinned tiles
//      first, then the person's ranking; Gary, 2026-12-12: "just default sort tiles/rows by usage with exception to
//      pinned tiles"), or, until an app moves to that, the older Most used row (`<MostUsedRow>`);
//   4. the notice members read (`UsageNotice` or `USAGE_NOTICE`) somewhere other than that screen, so a member who
//      is not an admin can see that use is counted.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

export interface UsageAnalyticsCheck { ok: boolean; problems: string[]; found: { tracker: string[]; door: string[]; screen: string[]; notice: string[]; mostUsed: string[] } }

const ROOTS = ['src', 'app', 'pages', 'lib', 'components']
const SKIP = new Set(['node_modules', '.next', 'dist', 'build', 'out', '.git', 'vendor', 'coverage'])
const SOURCE = /\.(tsx?|jsx?|mjs|cjs)$/
const TEST = /\.(test|spec)\.[cm]?[jt]sx?$|(^|\/)__tests__\//

function walk(dir: string): string[] {
  if (!existsSync(dir)) return []
  return readdirSync(dir).flatMap((name) => {
    if (SKIP.has(name)) return []
    const p = join(dir, name)
    return statSync(p).isDirectory() ? walk(p) : SOURCE.test(name) ? [p] : []
  })
}

const stripComments = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1')

export function checkUsageAnalytics({ repo = process.cwd() }: { repo?: string } = {}): UsageAnalyticsCheck {
  const files = ROOTS.flatMap((r) => walk(join(repo, r))).filter((f) => !TEST.test(relative(repo, f)))
  const found = { tracker: [] as string[], door: [] as string[], screen: [] as string[], notice: [] as string[], mostUsed: [] as string[] }
  const problems: string[] = []
  for (const f of files) {
    const text = stripComments(readFileSync(f, 'utf8'))
    const rel = relative(repo, f)
    if (/['"]@supersuit\/components\/usage-analytics\/tracker['"]/.test(text) && /<UsageTracker\b/.test(text)) {
      found.tracker.push(rel)
      if (/<UsageTracker\b[^>]*\bdisabled(\s*=\s*\{\s*true\s*\}|(?=[\s/>]))/.test(text)) problems.push(`${rel} mounts the usage tracker switched off (a bare \`disabled\`). Usage analytics are on in every app.`)
    }
    if (/['"]@supersuit\/components\/usage-analytics['"]/.test(text) && /\bcreateUsageIngest\s*\(/.test(text)) found.door.push(rel)
    if (/['"]@supersuit\/components\/usage-analytics\/report['"]/.test(text) && /\bUsageReport\b/.test(text)) found.screen.push(rel)
    if (/['"]@supersuit\/components\/usage-analytics(\/report)?['"]/.test(text) && /\b(UsageNotice|USAGE_NOTICE)\b/.test(text)) found.notice.push(rel)
    if (/['"]@supersuit\/components\/usage-analytics\/report['"]/.test(text) && /<MostUsedRow\b/.test(text)) found.mostUsed.push(rel)
    if (/['"]@supersuit\/components\/usage-analytics['"]/.test(text) && /\bresolveMostUsed\s*\(/.test(text)) found.mostUsed.push(rel)
  }
  if (!found.tracker.length) problems.push('No usage tracker: mount <UsageTracker endpoint="/api/usage" /> from @supersuit/components/usage-analytics/tracker in the signed-in layout.')
  if (!found.door.length) problems.push('No usage door: add a POST route built with createUsageIngest from @supersuit/components/usage-analytics, keeping events in the app\'s own database.')
  if (!found.screen.length) problems.push('No Analytics screen: render UsageReport from @supersuit/components/usage-analytics/report on an admins-only page.')
  if (!found.notice.filter((f) => !found.screen.includes(f)).length) problems.push('No notice for members: show UsageNotice (or USAGE_NOTICE) where every member can read it, such as the About page, not only on the admins\' Analytics screen.')
  if (!found.mostUsed.length) problems.push('Home not ordered by use: order the home\'s tiles with resolveMostUsed from @supersuit/components/usage-analytics (each person\'s pinned tiles first, then their own use, ranked weekly).')
  return { ok: problems.length === 0, problems, found }
}
