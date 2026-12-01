// The @supersuit registry: scripts/build-registry.mjs writes registry.json and public/r/<item>.json in
// shadcn's registry-item shape (https://ui.shadcn.com/schema/registry-item.json). Built locally; served at
// components.supersuit.co only after its first deploy.
import { spawnSync } from 'node:child_process'
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { compileTheme, UTILITY_NAMES, type BrandTheme } from '../src/theme/index.ts'

const ROOT = resolve(__dirname, '..')
const BUILD = join(ROOT, 'scripts', 'build-registry.mjs')
const tmp = mkdtempSync(join(tmpdir(), 'supersuit-registry-'))
afterAll(() => rmSync(tmp, { recursive: true, force: true }))

const build = (...args: string[]) => spawnSync(process.execPath, [BUILD, ...args], { cwd: ROOT, encoding: 'utf8' })
const OUT = join(tmp, 'out')
const first = build('--out', OUT)
const item = (name: string) => JSON.parse(readFileSync(join(OUT, 'public', 'r', `${name}.json`), 'utf8'))
const record = (path: string) => JSON.parse(readFileSync(join(ROOT, path), 'utf8')) as BrandTheme

const ITEMS = ['style', 'depth', 'theme-maison-dawn', 'theme-maison-night', 'theme-garden', 'sounds']
const DEPTH_URL = 'https://components.supersuit.co/r/depth.json'
const PARTS = [
  'avatar', 'badge', 'button', 'card', 'checkbox', 'dialog', 'drawer', 'dropdown-menu',
  'field', 'input', 'label', 'progress', 'radio-group', 'select', 'separator', 'sheet',
  'skeleton', 'sonner', 'spinner', 'switch', 'tabs', 'textarea',
]

// Each case may spawn the build (node strips the TypeScript of src/theme), which is slow on a busy machine.
describe('build-registry', { timeout: 60_000 }, () => {
  it('writes registry.json and the six items, exit 0', () => {
    expect(first.status, first.stderr).toBe(0)
    expect(readdirSync(join(OUT, 'public', 'r')).sort()).toEqual(ITEMS.map((n) => `${n}.json`).sort())
    const reg = JSON.parse(readFileSync(join(OUT, 'registry.json'), 'utf8'))
    expect(reg.$schema).toBe('https://ui.shadcn.com/schema/registry.json')
    expect(reg.name).toBe('supersuit')
    expect(reg.homepage).toBe('https://components.supersuit.co')
    expect(reg.items.map((i: { name: string }) => i.name)).toEqual(ITEMS)
    for (const i of reg.items) for (const f of i.files ?? []) expect(f.content, `${i.name} ${f.path}`).toBeUndefined()
  })

  it('every item is in the registry-item shape', () => {
    for (const name of ITEMS) {
      const it = item(name)
      expect(it.$schema).toBe('https://ui.shadcn.com/schema/registry-item.json')
      expect(it.name).toBe(name)
      expect(it.type).toMatch(/^registry:(style|item|theme|lib)$/)
      expect(typeof it.title).toBe('string')
      expect(typeof it.description).toBe('string')
      for (const f of it.files ?? []) {
        expect(typeof f.path).toBe('string')
        expect(typeof f.type).toBe('string')
        expect(typeof f.content).toBe('string')
      }
    }
  })

  it('depth is a registry:item whose css holds the eleven utilities and sets no variable', () => {
    const d = item('depth')
    expect(d.type).toBe('registry:item')
    expect(UTILITY_NAMES).toHaveLength(11)
    expect(Object.keys(d.css).sort()).toEqual(UTILITY_NAMES.map((n) => `@utility ${n}`).sort())
    expect(d.css['@utility elev-1']['--tw-shadow']).toBe('var(--elev-1)')
    expect(d.css['@utility pressed'].transform).toBe('translateY(var(--press-move))')
    expect(d.cssVars).toBeUndefined()
  })

  it.each([
    ['theme-maison-dawn', 'themes/maison-dawn.theme.json'],
    ['theme-maison-night', 'themes/maison-night.theme.json'],
    ['theme-garden', 'fixtures/garden/garden.theme.json'],
  ])('%s is the compiler\'s item for its record', (name, path) => {
    const { $schema, ...want } = compileTheme(record(path)).registryItem as Record<string, unknown>
    expect(item(name)).toEqual({ $schema, ...want })
    expect(item(name).type).toBe('registry:theme')
  })

  it('sounds is a registry:lib that installs the package engine', () => {
    const s = item('sounds')
    expect(s.type).toBe('registry:lib')
    expect(s.dependencies).toEqual(['@supersuit/components@^0.2.0'])
    expect(s.files).toHaveLength(1)
    expect(s.files[0].path).toBe('registry/sounds/install-sounds.ts')
    expect(s.files[0].type).toBe('registry:lib')
    expect(s.files[0].content).toContain("from '@supersuit/components/sound'")
    expect(s.files[0].content).toBe(readFileSync(join(ROOT, 'registry', 'sounds', 'install-sounds.ts'), 'utf8'))
  })

  it('style lists the 22 owned parts as they are on disk, each registry:ui', () => {
    const st = item('style')
    expect(st.type).toBe('registry:style')
    expect(st.files.map((f: { path: string }) => f.path)).toEqual(PARTS.map((p) => `registry/style/${p}.tsx`))
    for (const f of st.files) {
      expect(f.type).toBe('registry:ui')
      expect(f.content).toBe(readFileSync(join(ROOT, f.path), 'utf8'))
      expect(f.content).not.toContain('@/app/(create)')
    }
    expect(st.dependencies).toEqual(expect.arrayContaining(['@base-ui/react', 'class-variance-authority', 'lucide-react', 'sonner', 'next-themes']))
    expect(st.dependencies).not.toContain('react')
  })

  it('the raised parts carry their depth classes, and depend on the depth item', () => {
    const st = item('style')
    const part = (p: string) => st.files.find((f: { path: string }) => f.path.endsWith(`/${p}.tsx`)).content as string
    expect(part('button')).toContain('sheen-primary elev-primary')
    expect(part('button')).toContain('sheen-quiet elev-btn')
    expect(part('button')).toContain('active:pressed')
    expect(part('card')).toContain('elev-1 sheen-surface')
    for (const p of ['input', 'textarea']) expect(part(p)).toContain(' well ')
    for (const p of ['select', 'dropdown-menu', 'dialog', 'sheet']) expect(part(p)).toContain('elev-3 sheen-popover')
    expect(st.registryDependencies).toContain(DEPTH_URL)
  })

  it('--check is 0 against what it just wrote, and the committed registry is current', () => {
    const r = build('--out', OUT, '--check')
    expect(r.status, r.stdout + r.stderr).toBe(0)
    const committed = build('--check')
    expect(committed.status, committed.stdout + committed.stderr).toBe(0)
  })

  it('refuses an item whose record is missing, naming it, and writes nothing', () => {
    const root = join(tmp, 'root')
    for (const d of ['themes', 'fixtures', 'registry']) cpSync(join(ROOT, d), join(root, d), { recursive: true })
    rmSync(join(root, 'themes', 'maison-night.theme.json'))
    const out = join(tmp, 'refused')
    const r = build('--root', root, '--out', out)
    expect(r.status).toBe(1)
    expect(r.stderr).toMatch(/theme-maison-night: .*themes\/maison-night\.theme\.json/)
    expect(() => readdirSync(out)).toThrow()
  })

  it('refuses the sounds item when its file is missing, naming it', () => {
    const root = join(tmp, 'root2')
    for (const d of ['themes', 'fixtures', 'registry']) cpSync(join(ROOT, d), join(root, d), { recursive: true })
    rmSync(join(root, 'registry', 'sounds', 'install-sounds.ts'))
    const r = build('--root', root, '--out', join(tmp, 'refused2'))
    expect(r.status).toBe(1)
    expect(r.stderr).toMatch(/sounds: .*registry\/sounds\/install-sounds\.ts/)
  })
})
