#!/usr/bin/env node
// supersuit-usage-analytics-check: refuse an app built without its usage analytics (the tracker, the door, the
// Analytics screen and the members' notice). Every app's living:check runs it. Exit 0 present, 1 missing, 2 usage.
import { resolve } from 'node:path'
import { checkUsageAnalytics } from '../dist/usage-analytics/check/index.js'

const HELP = `supersuit-usage-analytics-check [--repo <app folder>] [--json]

Every app built on @supersuit/components counts its own use, first party, on by default. This refuses an app
that is missing any of the four parts: the tracker (<UsageTracker>), the door (createUsageIngest), the
Analytics screen (UsageReport) and the notice members read (UsageNotice or USAGE_NOTICE).
Exit 0 all present, 1 something missing, 2 a bad argument.`
const args = process.argv.slice(2)
if (args.includes('-h') || args.includes('--help')) { console.log(HELP); process.exit(0) }
let repo = process.cwd()
let json = false
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--repo' && args[i + 1]) repo = resolve(args[++i])
  else if (args[i] === '--json') json = true
  else { console.error(`unknown argument: ${args[i]}\n\n${HELP}`); process.exit(2) }
}
const r = checkUsageAnalytics({ repo })
if (json) console.log(JSON.stringify(r, null, 2))
else if (r.ok) console.log(`usage analytics: on (tracker ${r.found.tracker[0]}, door ${r.found.door[0]}, screen ${r.found.screen[0]})`)
else console.error(`usage analytics are missing from this app:\n${r.problems.map((p) => `  - ${p}`).join('\n')}`)
process.exit(r.ok ? 0 : 1)
