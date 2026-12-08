// AN UNSENT NOTE BELONGS TO THE MEMBER WHO MADE IT (SupersuitUp/cowitness#12). One browser can be signed into by
// several members (a family tablet). The field keeps its draft and its kept recordings per member, so the next member
// to open the same field sees an empty box, never the first member's words or voice ready to send under their name.
import { useState } from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import type { RecorderProps } from './recorder.js'
import { fieldDraftKey, fieldTakesKey, forgetMemberDrafts, memoryStore, type VoiceStore } from './store.js'
import { VoiceField } from './voice-field.js'

let take: ((r: { key: string; blob: Blob; ms: number }) => void) | null = null
const FakeMic = (p: RecorderProps) => { take = p.onTake; return <button type="button" data-voice-control="" aria-label="talk" /> }

function Field({ store, member }: { store: VoiceStore; member: string }) {
  const [v, setV] = useState('')
  return <VoiceField store={store} id="talk" member={member} label="Reply" value={v} onChange={setV} multiline Mic={FakeMic} toast={() => {}} />
}
const settle = () => act(async () => { await new Promise((r) => setTimeout(r, 30)) })

async function leaveANote(store: VoiceStore, member: string, words: string, key: string) {
  const seen = render(<Field store={store} member={member} />)
  await settle()
  await store.put('blobs', key, new Blob(['voice']))
  await act(async () => { take?.({ key, blob: new Blob(['voice']), ms: 3000 }) })
  expect(await screen.findByRole('button', { name: 'Play recording' })).toBeInTheDocument()
  fireEvent.change(screen.getByRole('textbox', { name: 'Reply' }), { target: { value: words } })
  seen.unmount()
  await settle()
}

it("a second member on the same device opens an empty box: no words and no recording of the first member's", async () => {
  const store = memoryStore()
  await leaveANote(store, 'ada', 'my unsent words', 'take-ada')
  const b = render(<Field store={store} member="bo" />)
  await settle()
  expect(screen.getByRole('textbox', { name: 'Reply' })).toHaveValue('')
  expect(screen.queryByRole('button', { name: 'Play recording' })).toBeNull()
  b.unmount()
  // ...and the first member still gets their own note back.
  render(<Field store={store} member="ada" />)
  expect(await screen.findByDisplayValue('my unsent words')).toBeInTheDocument()
  expect(await screen.findByRole('button', { name: 'Play recording' })).toBeInTheDocument()
})

it('a draft and a recording kept before members were named show for nobody, and are dropped from the device', async () => {
  const store = memoryStore()
  await store.put('kv', fieldDraftKey('talk'), 'whose words?')
  await store.put('blobs', 'take-old', new Blob(['voice']))
  await store.put('kv', fieldTakesKey('talk'), [{ key: 'take-old', ms: 2000 }])
  render(<Field store={store} member="bo" />)
  await settle()
  expect(screen.getByRole('textbox', { name: 'Reply' })).toHaveValue('')
  expect(screen.queryByRole('button', { name: 'Play recording' })).toBeNull()
  expect(await store.get('kv', fieldDraftKey('talk'))).toBeUndefined()
  expect(await store.get('kv', fieldTakesKey('talk'))).toBeUndefined()
  expect(await store.get('blobs', 'take-old')).toBeUndefined()
})

it("signing out forgets that member's drafts and recordings on the device, and leaves everyone else's", async () => {
  const store = memoryStore()
  await leaveANote(store, 'ada', 'ada words', 'take-ada')
  await leaveANote(store, 'bo', 'bo words', 'take-bo')
  await forgetMemberDrafts(store, 'ada')
  expect(await store.get('blobs', 'take-ada')).toBeUndefined()
  expect(await store.get('blobs', 'take-bo')).toBeDefined()
  const a = render(<Field store={store} member="ada" />)
  await settle()
  expect(screen.getByRole('textbox', { name: 'Reply' })).toHaveValue('')
  expect(screen.queryByRole('button', { name: 'Play recording' })).toBeNull()
  a.unmount()
  render(<Field store={store} member="bo" />)
  expect(await screen.findByDisplayValue('bo words')).toBeInTheDocument()
})
