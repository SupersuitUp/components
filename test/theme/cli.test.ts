import { spawnSync } from 'node:child_process'
import { appendFileSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'

const root = join(__dirname, '..', '..')
const bin = join(root, 'bin', 'supersuit-theme.mjs')
const run = (...args: string[]) => spawnSync(process.execPath, [bin, ...args], { cwd: root, encoding: 'utf8' })
const tmp = mkdtempSync(join(tmpdir(), 'supersuit-theme-'))
afterAll(() => rmSync(tmp, { recursive: true, force: true }))

// Each test spawns the CLI, so on a loaded machine a test runs past vitest's 5 s default; 30 s is the bound.
describe('supersuit-theme', { timeout: 30_000 }, () => {
  it('build writes three files and exits 0', () => {
    const out = join(tmp, 'a')
    const r = run('build', 'fixtures/garden/garden.theme.json', '--out', out)
    expect(r.status, r.stderr).toBe(0)
    expect(readdirSync(out).sort()).toEqual(['garden.css', 'garden.registry.json', 'garden.sounds.json'])
  })

  it('--check is 0 when current, 1 naming the output that differs', () => {
    const out = join(tmp, 'b')
    expect(run('build', 'fixtures/garden/garden.theme.json', '--out', out).status).toBe(0)
    expect(run('build', 'fixtures/garden/garden.theme.json', '--out', out, '--check').status).toBe(0)
    appendFileSync(join(out, 'garden.css'), '/* a hand edit */\n')
    const r = run('build', 'fixtures/garden/garden.theme.json', '--out', out, '--check')
    expect(r.status).toBe(1)
    expect(r.stdout).toMatch(/different\s+\S*garden\.css/)
    expect(r.stdout).toMatch(/current\s+\S*garden\.sounds\.json/)
    expect(r.stderr).toMatch(/not current: \S*garden\.css$/m)
  })

  it('--only depth with --scope and repeatable --map', () => {
    const out = join(tmp, 'c')
    const r = run('build', 'themes/maison-dawn.theme.json', '--out', out, '--only', 'depth', '--scope', 'html[data-depth="on"]',
      '--map', 'primary=var(--color-primary)', '--map', 'card=var(--color-card)')
    expect(r.status, r.stderr).toBe(0)
    const css = readFileSync(join(out, 'maison-dawn.depth.css'), 'utf8')
    expect(css).toContain('html[data-depth="on"] {')
    expect(css).toContain('--primary: var(--color-primary);')
    expect(css).toContain('--card: var(--color-card);')
    expect(css).toContain('--press-move: 2px;')
    expect(css).not.toContain('--background:')
  })

  it('--flat names its outputs flat', () => {
    const out = join(tmp, 'd')
    expect(run('build', 'themes/maison-dawn.theme.json', '--out', out, '--flat').status).toBe(0)
    expect(readFileSync(join(out, 'maison-dawn.flat.css'), 'utf8')).toContain('--press-move: 0px;')
  })

  it('--json reports the files', () => {
    const out = join(tmp, 'e')
    const r = run('build', 'fixtures/garden/garden.theme.json', '--out', out, '--json')
    expect(r.status).toBe(0)
    const j = JSON.parse(r.stdout)
    expect(j.ok).toBe(true)
    expect(j.files.map((f: any) => f.status)).toEqual(['written', 'written', 'written'])
  })

  it('a refused record exits 1 naming the field', () => {
    const r = run('build', 'test/theme/fixtures/bare-hex.theme.json', '--out', join(tmp, 'f'))
    expect(r.status).toBe(1)
    expect(r.stderr).toContain('colors.primary')
  })

  it('usage: --help is 0, no command or a bad flag is 2', () => {
    expect(run('--help').status).toBe(0)
    expect(run('--help').stdout).toContain('supersuit-theme build')
    // The spec has no public URL yet, so the help names the file, and the file is there.
    const spec = /The spec: (\S+SPEC\.md)/.exec(run('--help').stdout)?.[1]
    expect(spec, 'the help names the spec file').toBeTruthy()
    expect(existsSync(spec!)).toBe(true)
    expect(run('--help').stdout).not.toContain('standards.supersuit.co')
    const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
    expect(pkg.files).toContain('specs/brand-theme/')
    expect(run().status).toBe(2)
    expect(run('build', 'fixtures/garden/garden.theme.json', '--nope').status).toBe(2)
    expect(run('build', 'fixtures/garden/garden.theme.json', '--only', 'colour').status).toBe(2)
  })
})
