#!/usr/bin/env node
// supersuit-theme: compile a brand-theme/v1 record. Exit 0 done, 1 refused or different (--check), 2 usage.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
// The spec has no public URL yet: it ships in this package, beside the bin.
const SPEC = join(here, '..', 'specs', 'brand-theme', 'v1', 'SPEC.md')
const HELP = `supersuit-theme build <record> [--out <dir>] [--flat] [--only depth] [--scope <selector>]
                     [--map <role>=<css value>]... [--check] [--json]

Compile a brand-theme/v1 record into three files:
  <id>.css             the variables and the depth utilities
  <id>.registry.json   a shadcn registry:theme item
  <id>.sounds.json     the sound recipe
--flat writes round 1 (every depth setting at zero) as <id>.flat.*; --only depth writes only the depth
variables and --raised, no colour roles and no utilities, as <id>.depth.*.
The spec: ${SPEC} (no public URL yet)

  --out <dir>        where to write (default: the current folder)
  --scope <sel>      the selector the variables sit under (default .theme-<id>, [data-theme="<id>"])
  --map role=value   an extra variable inside the scope, repeatable (--map primary=var(--color-primary))
  --check            write nothing; exit 1 naming each output that is not what build would write
  --json             print the result as JSON

Exit codes: 0 done, 1 refused record or an output differs, 2 usage.`

async function loadTheme() {
  const built = join(here, '..', 'dist', 'theme', 'index.js')
  if (existsSync(built)) return import(built)
  return import(join(here, '..', 'src', 'theme', 'index.ts'))
}

function usage(words) {
  process.stderr.write(`supersuit-theme: ${words}\n\n${HELP}\n`)
  process.exit(2)
}

const argv = process.argv.slice(2)
if (argv.includes('--help') || argv.includes('-h')) {
  process.stdout.write(HELP + '\n')
  process.exit(0)
}
const [cmd, record, ...rest] = argv
if (cmd !== 'build') usage(cmd ? `unknown command "${cmd}"` : 'no command')
if (!record || record.startsWith('--')) usage('no record named')

const o = { out: '.', flat: false, only: undefined, scope: undefined, map: {}, check: false, json: false }
for (let i = 0; i < rest.length; i++) {
  const a = rest[i]
  const val = () => {
    const v = rest[++i]
    if (v === undefined) usage(`${a} needs a value`)
    return v
  }
  if (a === '--out') o.out = val()
  else if (a === '--flat') o.flat = true
  else if (a === '--only') {
    const v = val()
    if (v !== 'depth') usage(`--only takes "depth", not "${v}"`)
    o.only = v
  } else if (a === '--scope') o.scope = val()
  else if (a === '--map') {
    const v = val()
    const eq = v.indexOf('=')
    if (eq < 1) usage(`--map takes <role>=<css value>, not "${v}"`)
    o.map[v.slice(0, eq).replace(/^--/, '')] = v.slice(eq + 1)
  } else if (a === '--check') o.check = true
  else if (a === '--json') o.json = true
  else usage(`unknown flag "${a}"`)
}

const { compileTheme } = await loadTheme()
let r
try {
  r = JSON.parse(readFileSync(resolve(record), 'utf8'))
} catch (e) {
  process.stderr.write(`supersuit-theme: cannot read ${record}: ${e.message}\n`)
  process.exit(1)
}
let out
try {
  out = compileTheme(r, { flat: o.flat, only: o.only, scope: o.scope, map: o.map })
} catch (e) {
  if (o.json) process.stdout.write(JSON.stringify({ ok: false, refused: e.message }) + '\n')
  process.stderr.write(`supersuit-theme: ${record}: ${e.message}\n`)
  process.exit(1)
}

const base = `${r.id}${o.flat ? '.flat' : ''}${o.only ? '.depth' : ''}`
const files = [
  [`${base}.css`, out.css],
  [`${base}.registry.json`, JSON.stringify(out.registryItem, null, 2) + '\n'],
  [`${base}.sounds.json`, JSON.stringify(out.sounds, null, 2) + '\n'],
]
const dir = resolve(o.out)
const report = []
for (const [name, text] of files) {
  const path = join(dir, name)
  if (o.check) {
    const have = existsSync(path) ? readFileSync(path, 'utf8') : null
    report.push({ path, status: have === null ? 'missing' : have === text ? 'current' : 'different' })
  } else {
    mkdirSync(dir, { recursive: true })
    writeFileSync(path, text)
    report.push({ path, status: 'written' })
  }
}
const bad = report.filter((f) => f.status === 'missing' || f.status === 'different')
if (o.json) process.stdout.write(JSON.stringify({ ok: bad.length === 0, files: report }, null, 2) + '\n')
else for (const f of report) process.stdout.write(`${f.status.padEnd(9)} ${f.path}\n`)
if (bad.length) {
  if (!o.json) process.stderr.write(`supersuit-theme: not current: ${bad.map((f) => f.path).join(', ')}\n`)
  process.exit(1)
}
