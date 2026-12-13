// The check that refuses an app without its usage analytics (src/usage-analytics/check).
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { checkUsageAnalytics } from '../../src/usage-analytics/check/index.js'

const FULL = {
  'src/app/layout.tsx': `import { UsageTracker } from '@supersuit/components/usage-analytics/tracker'\nexport default () => <UsageTracker endpoint="/api/usage" />`,
  'src/app/api/usage/route.ts': `import { createUsageIngest } from '@supersuit/components/usage-analytics'\nexport const POST = createUsageIngest({ store, identify })`,
  'src/app/analytics/page.tsx': `import { UsageReport } from '@supersuit/components/usage-analytics/report'\nexport default () => <UsageReport summary={s} />`,
  'src/app/about/page.tsx': `import { UsageNotice } from '@supersuit/components/usage-analytics/report'\nexport default () => <UsageNotice />`,
  'src/app/page.tsx': `import { MostUsedRow } from '@supersuit/components/usage-analytics/report'\nexport default () => <MostUsedRow items={[]} />`,
}
let dirs: string[] = []
function app(files: Record<string, string>) {
  const d = mkdtempSync(join(tmpdir(), 'ua-check-'))
  dirs.push(d)
  for (const [p, text] of Object.entries(files)) { mkdirSync(join(d, p, '..'), { recursive: true }); writeFileSync(join(d, p), text) }
  return d
}
afterEach(() => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); dirs = [] })

test('an app with all four parts passes', () => {
  expect(checkUsageAnalytics({ repo: app(FULL) })).toMatchObject({ ok: true, problems: [] })
})

test.each(Object.keys(FULL))('an app missing %s fails', (missing) => {
  const files = { ...FULL } as Record<string, string>
  delete files[missing]
  const r = checkUsageAnalytics({ repo: app(files) })
  expect(r.ok).toBe(false)
  expect(r.problems).toHaveLength(1)
})

test('a tracker switched off, or only named in a comment or a test, does not count', () => {
  expect(checkUsageAnalytics({ repo: app({ ...FULL, 'src/app/layout.tsx': FULL['src/app/layout.tsx'].replace('/>', 'disabled />') }) }).problems[0]).toMatch(/switched off/)
  const commented = { ...FULL, 'src/app/layout.tsx': `// import { UsageTracker } from '@supersuit/components/usage-analytics/tracker'\n// <UsageTracker />`, 'src/app/layout.test.tsx': FULL['src/app/layout.tsx'] }
  expect(checkUsageAnalytics({ repo: app(commented) }).problems[0]).toMatch(/No usage tracker/)
})

test('a notice only on the admins\' screen is not one members can read', () => {
  const files = { ...FULL, 'src/app/analytics/page.tsx': `import { UsageReport, UsageNotice } from '@supersuit/components/usage-analytics/report'\n<UsageReport /><UsageNotice />` } as Record<string, string>
  delete files['src/app/about/page.tsx']
  expect(checkUsageAnalytics({ repo: app(files) }).problems[0]).toMatch(/No notice for members/)
})

test('a home ordered by each person\'s own use (resolveMostUsed) passes without the Most used row', () => {
  const files = { ...FULL, 'src/lib/home-order.ts': `import { resolveMostUsed } from '@supersuit/components/usage-analytics'\nexport const read = (o) => resolveMostUsed(o)` } as Record<string, string>
  delete files['src/app/page.tsx']
  expect(checkUsageAnalytics({ repo: app(files) })).toMatchObject({ ok: true, problems: [] })
})

test('a home neither ordered by use nor drawing the row fails, and resolveMostUsed named only in a test does not count', () => {
  const files = { ...FULL, 'src/lib/home-order.test.ts': `import { resolveMostUsed } from '@supersuit/components/usage-analytics'\nresolveMostUsed(o)` } as Record<string, string>
  delete files['src/app/page.tsx']
  const r = checkUsageAnalytics({ repo: app(files) })
  expect(r.problems).toEqual([expect.stringMatching(/^Home not ordered by use/)])
})

test('a tracker driven by a flag is allowed: only a bare disabled is refused', () => {
  const files = { ...FULL, 'src/app/layout.tsx': FULL['src/app/layout.tsx'].replace('/>', 'disabled={DEMO} />') }
  expect(checkUsageAnalytics({ repo: app(files) }).ok).toBe(true)
})
