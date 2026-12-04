// The owners' controls (src/usage-analytics/controls.ts and the report's UsageControls): an admin switches recording
// off and on, and deletes every kept event. With recording off the door keeps nothing. A member who is not an admin
// changes nothing, and a delete needs its confirmation box.
import { render, screen } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import {
  createUsageIngest, createUsageControl, memoryUsageStore, memoryUsageSettings, firestoreUsageStore, firestoreUsageSettings,
  type UsageEvent, type FirestoreLike,
} from '../../src/usage-analytics/index.js'
import { UsageControls } from '../../src/usage-analytics/report/index.js'

const at = new Date('2026-12-04T10:00:00.000Z')
const ev = (o: Partial<UsageEvent> = {}): UsageEvent => ({ kind: 'view', path: '/', tile: null, action: null, ms: null, device: 'phone', member: 'ada', role: 'admin', at: at.toISOString(), ...o })
const post = (body: unknown) => new Request('https://app.test/api/usage', { method: 'POST', body: JSON.stringify(body) })
const form = (fields: Record<string, string>) => new Request('https://app.test/api/usage/controls', { method: 'POST', body: new URLSearchParams(fields) })

describe('recording off', () => {
  test('the door keeps nothing while recording is off, and keeps again once it is back on', async () => {
    const store = memoryUsageStore()
    const settings = memoryUsageSettings({ recording: false })
    const door = createUsageIngest({ store, identify: async () => ({ member: 'ada' }), recording: async () => (await settings.get()).recording, now: () => at })
    expect((await door(post([{ kind: 'view', path: '/', device: 'phone' }]))).status).toBe(204)
    expect(store.events).toHaveLength(0)
    await settings.set({ recording: true, changedAt: at.toISOString(), changedBy: 'ada' })
    await door(post([{ kind: 'view', path: '/', device: 'phone' }]))
    expect(store.events).toHaveLength(1)
  })
  test('settings start with recording on', async () => {
    expect((await memoryUsageSettings().get()).recording).toBe(true)
  })
})

describe('createUsageControl', () => {
  const setup = (who: { member: string; role?: string } | null = { member: 'ada', role: 'admin' }) => {
    const store = memoryUsageStore([ev(), ev({ member: 'bo' })])
    const settings = memoryUsageSettings()
    const control = createUsageControl({ store, settings, authorize: async () => (who?.role === 'admin' ? who : null), back: '/analytics', now: () => at })
    return { store, settings, control }
  }
  test('an admin switches recording off and on, and the change says who and when', async () => {
    const { settings, control } = setup()
    const off = await control(form({ do: 'pause' }))
    expect(off.status).toBe(303)
    expect(off.headers.get('location')).toBe('https://app.test/analytics')
    expect(await settings.get()).toEqual({ recording: false, changedAt: at.toISOString(), changedBy: 'ada' })
    await control(form({ do: 'resume' }))
    expect((await settings.get()).recording).toBe(true)
  })
  test('a delete removes every kept event, only with the confirmation box', async () => {
    const { store, control } = setup()
    expect((await control(form({ do: 'delete' }))).status).toBe(400)
    expect(store.events).toHaveLength(2)
    expect((await control(form({ do: 'delete', confirm: 'delete' }))).status).toBe(303)
    expect(store.events).toHaveLength(0)
  })
  test('anyone who is not an admin changes nothing', async () => {
    const { store, settings, control } = setup({ member: 'bo', role: 'member' })
    expect((await control(form({ do: 'pause' }))).status).toBe(403)
    expect((await control(form({ do: 'delete', confirm: 'delete' }))).status).toBe(403)
    expect(store.events).toHaveLength(2)
    expect((await settings.get()).recording).toBe(true)
  })
  test('an unknown action and a GET change nothing', async () => {
    const { control } = setup()
    expect((await control(form({ do: 'export' }))).status).toBe(400)
    expect((await control(new Request('https://app.test/api/usage/controls'))).status).toBe(405)
  })
})

describe('the Firestore halves', () => {
  test('clear deletes every document in the collection, in batches', async () => {
    const docs = Array.from({ length: 450 }, (_, i) => ({ ref: `d${i}` }))
    const deleted: unknown[] = []
    const db = {
      collection: () => ({ limit: (n: number) => ({ get: async () => ({ docs: docs.splice(0, n) }) }) }),
      batch: () => ({ delete: (r: unknown) => { deleted.push(r) }, set() {}, commit: async () => undefined }),
    } as unknown as FirestoreLike
    expect(await firestoreUsageStore(db, 'c/x/usage_events').clear!()).toBe(450)
    expect(deleted).toHaveLength(450)
  })
  test('the settings document reads on by default and saves what it is given', async () => {
    let saved: Record<string, unknown> | null = null
    const db = { doc: () => ({ get: async () => ({ exists: saved !== null, data: () => saved }), set: async (d: Record<string, unknown>) => { saved = d } }) }
    const s = firestoreUsageSettings(db, 'c/x/usage_settings/recording')
    expect(await s.get()).toEqual({ recording: true, changedAt: null, changedBy: null })
    await s.set({ recording: false, changedAt: at.toISOString(), changedBy: 'ada' })
    expect(await s.get()).toEqual({ recording: false, changedAt: at.toISOString(), changedBy: 'ada' })
  })
})

describe('UsageControls', () => {
  test('says whether recording is on, and offers the switch and the delete', () => {
    render(<UsageControls recording={true} action="/api/usage/controls" />)
    expect(screen.getByText('Recording is on.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Switch recording off' })).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'Yes, delete all usage data' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Delete all usage data' })).toBeInTheDocument()
  })
  test('with recording off it offers to switch it back on, and renders on the server', () => {
    render(<UsageControls recording={false} action="/api/usage/controls" />)
    expect(screen.getByText('Recording is off. Nothing new is kept.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Switch recording on' })).toBeInTheDocument()
    expect(renderToString(<UsageControls recording={true} action="/x" />)).toContain('data-usage-controls')
  })
})
