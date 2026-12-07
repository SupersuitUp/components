// THE DEVICE STORE an app hands the field: the database opens in the background, so the field can be drawn at once,
// and a browser with no database (a private window, a test) falls back to one that lives as long as the page.
import { expect, it } from 'vitest'
import { lazyVoiceStore } from './device-store.js'
import { memoryStore } from './store.js'

it('every call waits for the store to open, then goes to it', async () => {
  const real = memoryStore()
  let open!: (s: typeof real) => void
  const store = lazyVoiceStore(() => new Promise((r) => { open = r }))
  const put = store.put('blobs', 'k', 'v')
  open(real)
  await put
  expect(await real.get('blobs', 'k')).toBe('v')
  expect(await store.get('blobs', 'k')).toBe('v')
  await store.del('blobs', 'k')
  expect(await real.get('blobs', 'k')).toBeUndefined()
})

it('a store that cannot open falls back to one in memory, and nothing throws', async () => {
  const store = lazyVoiceStore(() => Promise.reject(new Error('no IndexedDB')))
  await store.put('kv', 'draft', 'hello')
  expect(await store.get('kv', 'draft')).toBe('hello')
})
