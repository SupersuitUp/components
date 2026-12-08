// THE VAULT: where the field keeps what a person said or typed until it is safe somewhere else.
//
// The field never opens a database itself. The app hands it a store with two shelves: `kv` for small
// records (the typed draft, the list of kept recordings) and `blobs` for audio. Its shape is the one
// @supersuit/suggest-a-change's IndexedDB store already has, so an app using that store passes it
// straight in. `memoryStore()` is for tests and for a page that has nowhere to keep anything.

export type Shelf = 'kv' | 'blobs' | (string & {})
export interface VoiceStore {
  get<T = unknown>(shelf: Shelf, key: string): Promise<T | undefined>
  put(shelf: Shelf, key: string, value: unknown): Promise<void>
  del(shelf: Shelf, key: string): Promise<void>
}

/** A store that lives as long as the page. Nothing survives a reload, so use it only where nothing must. */
export function memoryStore(): VoiceStore & { dump(): Record<string, Record<string, unknown>> } {
  const shelves = new Map<string, Map<string, unknown>>()
  const shelf = (s: string) => { let m = shelves.get(s); if (!m) shelves.set(s, (m = new Map())); return m }
  return {
    async get<T>(s: Shelf, k: string) { return shelf(s).get(k) as T | undefined },
    async put(s, k, v) { shelf(s).set(k, v) },
    async del(s, k) { shelf(s).delete(k) },
    dump: () => Object.fromEntries([...shelves].map(([s, m]) => [s, Object.fromEntries(m)])),
  }
}

/** A recording kept on this device: its blob is `blobs/<key>`, and `ms` is how long it ran. */
export interface KeptTake { key: string; ms: number; heard?: true }

export const fieldDraftKey = (id: string) => `vfdraft:${id}`
export const fieldTakesKey = (id: string) => `vftakes:${id}`

// ONE DEVICE, SEVERAL MEMBERS (SupersuitUp/cowitness#12). A browser can be signed into by more than one person (a
// family tablet), so a field given `member` keeps its draft and takes under that member's own id, and the next member
// opens an empty box. Each member's field ids are listed under `vfmember:<member>`, which is how sign-out finds them.
/** The id a field's draft and takes are kept under: the member's own when one is named. */
export const memberFieldId = (id: string, member?: string) => (member ? `@${encodeURIComponent(member)}:${id}` : id)
const memberIndexKey = (member: string) => `vfmember:${encodeURIComponent(member)}`

/** Lists a field under its member, so forgetMemberDrafts can find it. */
export async function rememberMemberField(store: VoiceStore, member: string, id: string) {
  const had = (await store.get<string[]>('kv', memberIndexKey(member))) ?? []
  if (!had.includes(id)) await store.put('kv', memberIndexKey(member), [...had, id])
}

/** Deletes a field's draft, its kept takes and their audio. `fieldId` is the stored id (memberFieldId's answer). */
export async function dropField(store: VoiceStore, fieldId: string) {
  for (const t of (await store.get<KeptTake[]>('kv', fieldTakesKey(fieldId))) ?? []) await store.del('blobs', t.key)
  await store.del('kv', fieldTakesKey(fieldId))
  await store.del('kv', fieldDraftKey(fieldId))
}

/** Sign-out: forget every draft and kept recording this member left on the device. Other members' stay. */
export async function forgetMemberDrafts(store: VoiceStore, member: string) {
  for (const id of (await store.get<string[]>('kv', memberIndexKey(member))) ?? []) await dropField(store, memberFieldId(id, member))
  await store.del('kv', memberIndexKey(member))
}

/** The words were sent: forget the draft. Runs after the click's render, so a field unmounting in
 *  that render cannot write the draft back behind it. */
export function clearFieldDraft(store: VoiceStore, id: string) { setTimeout(() => void store.del('kv', fieldDraftKey(id)), 0) }

/** A recording for this field, kept on the device until it is safely somewhere else. */
export async function keepFieldTake(store: VoiceStore, id: string, t: KeptTake) {
  const had = (await store.get<KeptTake[]>('kv', fieldTakesKey(id))) ?? []
  const was = had.find((x) => x.key === t.key)
  if (!was) await store.put('kv', fieldTakesKey(id), [...had, t])
  else if (t.heard && !was.heard) await store.put('kv', fieldTakesKey(id), had.map((x) => (x.key === t.key ? { ...x, heard: true as const } : x)))
}

export async function forgetFieldTake(store: VoiceStore, id: string, key: string) {
  const left = ((await store.get<KeptTake[]>('kv', fieldTakesKey(id))) ?? []).filter((x) => x.key !== key)
  if (left.length) await store.put('kv', fieldTakesKey(id), left); else await store.del('kv', fieldTakesKey(id))
}

export const keptTakes = async (store: VoiceStore, id: string) => (await store.get<KeptTake[]>('kv', fieldTakesKey(id))) ?? []

/** The audio of a kept recording, for an app that sends it somewhere itself. */
export const takeBlob = (store: VoiceStore, key: string) => store.get<Blob>('blobs', key)

export const newTakeKey = () => `take-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
