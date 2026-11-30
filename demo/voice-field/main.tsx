// The five approved states, live, in both themes: `npx vite demo/voice-field` to look, or build it and screenshot it.
// Each state is driven with fakes (a microphone that opens at once, a transcriber that never answers, one that is
// always away), so the page shows exactly the moment the mockup shows.
import { useEffect, useRef, useState, type ReactElement } from 'react'
import { createRoot } from 'react-dom/client'
import '../../src/voice-field/styles.css'
import { fieldTakesKey, memoryStore, pressVoice, VoiceField, type StartTake, type VoiceStore } from '../../src/voice-field/index.js'

const mic: StartTake = async (_s, key) => {
  const started = Date.now() - 8200
  let t = 0
  return { started, level: () => 0.05 + 0.04 * Math.sin(t++), stop: async () => ({ key, blob: new Blob(['a']), ms: 8200 }), cancel: async () => {} }
}

function Recording() {
  const [v, setV] = useState('It shows how one quiet button')
  const host = useRef<HTMLDivElement>(null)
  useEffect(() => { const b = host.current?.querySelector('[data-voice-control]'); if (b) pressVoice(b, 'toggle') }, [])
  return <div ref={host}><VoiceField store={memoryStore()} id="rec" label="Note" multiline value={v} onChange={setV} startTake={mic} persist={false} toast={() => {}} /></div>
}
function Writing() {
  const [v, setV] = useState('It shows how one quiet button')
  const host = useRef<HTMLDivElement>(null)
  const [store] = useState(memoryStore)
  useEffect(() => { const b = host.current?.querySelector('[data-voice-control]'); if (!b) return; pressVoice(b, 'toggle'); setTimeout(() => pressVoice(b, 'toggle'), 50) }, [])
  return <div ref={host}><VoiceField store={store} id="wr" label="Note" multiline value={v} onChange={setV} startTake={mic} persist={false} toast={() => {}} transcribe={() => new Promise(() => {})} /></div>
}
function Saved() {
  const [store, setStore] = useState<VoiceStore | null>(null)
  useEffect(() => {
    const s = memoryStore()
    const bytes = new Uint8Array(4000).map((_, i) => 128 + Math.round(100 * Math.sin(i / 37) * Math.abs(Math.sin(i / 400))))
    void s.put('blobs', 'k', new Blob([bytes])).then(() => s.put('kv', fieldTakesKey('saved'), [{ key: 'k', ms: 12_000 }])).then(() => setStore(s))
  }, [])
  const [v, setV] = useState('')
  return store ? <VoiceField store={store} id="saved" label="Note" multiline value={v} onChange={setV} persist={false} toast={() => {}}
    transcribe={async () => { throw new Error('offline') }} reach={{ mark() {}, check: async () => false }} /> : null
}
function Plain({ initial, send, placeholder }: { initial: string; send?: boolean; placeholder?: string }) {
  const [v, setV] = useState(initial)
  return <VoiceField store={memoryStore()} id={`p${initial.length}`} label="Note" multiline value={v} onChange={setV} placeholder={placeholder} persist={false} toast={() => {}} onSend={send ? () => {} : undefined} autoFocus />
}

function Band({ theme }: { theme: string }) {
  const states: [string, ReactElement][] = [
    ['1 Empty', <Plain initial="" placeholder="Why it matters (optional)" />],
    ['2 Recording', <Recording />],
    ['3 Turning speech into words', <Writing />],
    ['4 Words filled in', <Plain initial="It shows how one quiet button can replace a whole form. Worth trying on the expenses sheet." send />],
    ['5 Saved, not sent yet', <Saved />],
  ]
  return (
    <section className={theme} style={{ background: 'var(--vf-ground)', color: 'var(--vf-text)', padding: '24px 18px', fontFamily: 'var(--vf-font)' }}>
      {states.map(([name, el]) => <div key={name} style={{ marginBottom: 22 }}><p style={{ margin: '0 0 8px', fontWeight: 600 }}>{name}</p>{el}</div>)}
    </section>
  )
}

createRoot(document.getElementById('root')!).render(<><Band theme="vf-theme-dawn" /><Band theme="vf-theme-night" /></>)
