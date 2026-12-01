// The 22 owned parts in registry/style/: shadcn's base-nova source (scripts/fetch-parts.mjs) with our edits
// applied by scripts/own-parts.mjs. The files are read as text; nothing here renders them.
import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const ROOT = resolve(__dirname, '..')
const STYLE = join(ROOT, 'registry', 'style')
const OWN = join(ROOT, 'scripts', 'own-parts.mjs')

const PARTS = [
  'avatar', 'badge', 'button', 'card', 'checkbox', 'dialog', 'drawer', 'dropdown-menu',
  'field', 'input', 'label', 'progress', 'radio-group', 'select', 'separator', 'sheet',
  'skeleton', 'sonner', 'spinner', 'switch', 'tabs', 'textarea',
]

const read = (part: string) => readFileSync(join(STYLE, `${part}.tsx`), 'utf8')
const source = () => JSON.parse(readFileSync(join(STYLE, 'SOURCE.json'), 'utf8'))
const own = (dir: string) => spawnSync(process.execPath, [OWN, '--dir', dir], { encoding: 'utf8' })

// A copy of registry/style in a scratch folder, removed after the test.
function scratchCopy(): string {
  const dir = mkdtempSync(join(tmpdir(), 'style-parts-'))
  cpSync(STYLE, dir, { recursive: true })
  return dir
}
const snapshot = (dir: string) =>
  Object.fromEntries(readdirSync(dir).map((f) => [f, readFileSync(join(dir, f), 'utf8')]))

test('every part is present, or SOURCE.json says why it is not', () => {
  const missing = new Map<string, string>(
    source().parts.filter((p: { missing?: string }) => p.missing).map((p: { part: string; missing: string }) => [p.part, p.missing]),
  )
  for (const part of PARTS) {
    if (missing.has(part)) expect(missing.get(part)).toMatch(/\S/)
    else expect(existsSync(join(STYLE, `${part}.tsx`)), `${part}.tsx`).toBe(true)
  }
})

test('SOURCE.json records the URL, date and sha256 of each fetched file', () => {
  const s = source()
  expect(s.style).toBe('base-nova')
  expect(Number.isNaN(Date.parse(s.fetchedAt))).toBe(false)
  expect(s.parts.map((p: { part: string }) => p.part).sort()).toEqual([...PARTS].sort())
  for (const p of s.parts) {
    expect(p.url).toBe(`https://ui.shadcn.com/r/styles/base-nova/${p.part}.json`)
    if (!p.missing) for (const f of p.files) expect(f.sha256).toMatch(/^[0-9a-f]{64}$/)
  }
})

// Each raised part carries its depth level; the classes are defined by the depth utilities.
const DEPTH: Array<[string, string[]]> = [
  ['button', [
    'bg-primary sheen-primary elev-primary text-primary-foreground hover:brightness-105',
    'border-transparent bg-[var(--raised)] sheen-quiet elev-btn',
    'bg-secondary sheen-tint elev-btn',
    'bg-[color-mix(in_oklab,var(--destructive)_12%,var(--raised))] sheen-tint elev-btn text-destructive',
  ]],
  ['card', ['rounded-lg bg-card', 'elev-1 sheen-surface']],
  ['input', ['bg-[var(--field)] well px-3.5']],
  ['textarea', ['bg-[var(--field)] well px-3.5']],
  ['select', ['elev-3 sheen-popover']],
  ['dropdown-menu', ['elev-3 sheen-popover']],
  ['dialog', ['elev-3 sheen-popover']],
  ['sheet', ['elev-3 sheen-popover']],
]
test.each(DEPTH)('%s carries its depth classes', (part, classes) => {
  const text = read(part)
  for (const c of classes) expect(text).toContain(c)
})

test('popups and the card lose the shadow and ring the depth level replaces', () => {
  expect(read('card')).not.toContain('ring-1 ring-foreground/10')
  for (const part of ['select', 'dropdown-menu', 'dialog']) expect(read(part)).not.toMatch(/shadow-(md|lg) ring-1 ring-foreground\/10|ring-1 ring-foreground\/10/)
  expect(read('sheet')).not.toContain('text-popover-foreground shadow-lg')
})

test('button presses with the depth press, not a translate', () => {
  const b = read('button')
  expect(b).toContain('active:pressed data-[pressed=true]:pressed')
  expect(b).not.toContain('translate-y-px')
})

test('targets are phone-sized: 44 default, 36 small, 48 large', () => {
  const b = read('button')
  expect(b).toMatch(/default:\s*"h-11 /)
  expect(b).toContain('sm: "h-9 ')
  expect(b).toContain('lg: "h-12 ')
  expect(b).toContain('icon: "size-11"')
  expect(b).toContain('"icon-lg": "size-12"')
  expect(read('input')).toContain('h-11 w-full')
})

test('the spike\'s gallery-only container prop is not ported', () => {
  for (const part of ['dialog', 'sheet']) expect(read(part)).not.toContain('container={container}')
})

// Base UI parts set data-slot through useRender's state (`slot: "badge"`), the rest as an attribute.
// sonner.tsx is the one exception: shadcn ships its Toaster with no data-slot, so there is none to keep.
const SLOTLESS = new Set(['sonner'])
test.each(PARTS.filter((p) => !SLOTLESS.has(p)))('%s keeps a data-slot', (part) => {
  expect(read(part)).toMatch(/data-slot="[^"]+"|\bslot:\s*"[^"]+"/)
})

test('own-parts.mjs run twice changes nothing', () => {
  const dir = scratchCopy()
  try {
    const before = snapshot(dir)
    for (let i = 0; i < 2; i++) {
      const r = own(dir)
      expect(r.status, r.stderr).toBe(0)
    }
    expect(snapshot(dir)).toEqual(before)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('own-parts.mjs refuses when an anchor is gone, naming the file and the anchor', () => {
  const dir = scratchCopy()
  try {
    const f = join(dir, 'sheet.tsx')
    // Remove both the shadcn anchor and our edit, so the edit has nowhere to go.
    writeFileSync(f, readFileSync(f, 'utf8').replaceAll('text-popover-foreground elev-3 sheen-popover', 'text-popover-foreground'))
    const r = own(dir)
    expect(r.status).toBe(1)
    expect(r.stderr).toContain('sheet.tsx')
    expect(r.stderr).toContain('text-popover-foreground shadow-lg')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

// shadcn's source draws icons through IconPlaceholder, a component that exists only inside shadcn's own
// website. A part shipped with it does not compile in anyone's app, so own-parts.mjs swaps every
// placeholder for the lucide-react icon it names.
test.each(PARTS)('%s imports nothing from shadcn\'s own site', (part) => {
  const text = read(part)
  expect(text).not.toContain('IconPlaceholder')
  expect(text).not.toContain('@/app/(create)')
})

test('sonner draws lucide-react icons', () => {
  const s = read('sonner')
  expect(s).toContain('import { CircleCheckIcon, InfoIcon, Loader2Icon, OctagonXIcon, TriangleAlertIcon } from "lucide-react"')
  expect(s).toContain('<CircleCheckIcon className="size-4" />')
  expect(s).toContain('<Loader2Icon className="size-4 animate-spin" />')
})

test('spinner keeps its props on the lucide icon', () => {
  const s = read('spinner')
  expect(s).toContain('import { Loader2Icon } from "lucide-react"')
  expect(s).toMatch(/<Loader2Icon\n\s+data-slot="spinner"[\s\S]*\{\.\.\.props\}\n\s+\/>/)
})

test('a part with no placeholder icon left gets a lucide-only close icon', () => {
  expect(read('dialog')).toMatch(/<XIcon\s*\/>/)
})

test('swapIcons refuses a placeholder with no lucide name, naming the file', async () => {
  const { swapIcons } = await import('../scripts/own-parts.mjs')
  const text = 'import { IconPlaceholder } from "@/app/(create)/components/icon-placeholder"\n<IconPlaceholder tabler="IconX" />'
  expect(() => swapIcons('x.tsx', text)).toThrow(/x\.tsx: an IconPlaceholder names no lucide icon/)
})
