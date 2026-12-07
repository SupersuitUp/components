// THE DEVICE STORE: where an app keeps the field's drafts and recordings. The browser's database opens in the
// background, so the field draws at once; every call waits for it. A browser with no database (a private window,
// a test) gets a store that lives as long as the page, and nothing throws.
import { openStore } from '@supersuit/suggest-a-change/client'
import { memoryStore, type VoiceStore } from './store.js'

export function lazyVoiceStore(open: () => Promise<VoiceStore>): VoiceStore {
  let opened: Promise<VoiceStore> | null = null
  const ready = () => (opened ??= open().catch(() => memoryStore()))
  return {
    get: async (s, k) => (await ready()).get(s, k),
    put: async (s, k, v) => (await ready()).put(s, k, v),
    del: async (s, k) => (await ready()).del(s, k),
  }
}

/** The field's store on this device, in the browser's database under `name`. */
export const deviceVoiceStore = (name = 'supersuit-voice-field'): VoiceStore => lazyVoiceStore(() => openStore(name) as Promise<VoiceStore>)
