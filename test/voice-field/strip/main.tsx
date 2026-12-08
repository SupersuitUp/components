// The layout fixture for strip.spec.ts: state 6 (a take that became words, kept with "Send the recording too") in a
// page with a 16 px gutter, so the box is the viewport less 32 px. `?off` draws state 7. The take's audio is a
// speech-like envelope, so its peaks vary along the whole row.
import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '../../../src/voice-field/styles.css'
import { fieldTakesKey, memoryStore, VoiceField, type VoiceStore } from '../../../src/voice-field/index.js'

const WORDS = 'Thank you for Robin, and for a quiet morning together.'
const ticked = !new URLSearchParams(location.search).has('off')

function Attached() {
  const [store, setStore] = useState<VoiceStore | null>(null)
  useEffect(() => {
    const s = memoryStore()
    const bytes = new Uint8Array(24000).map((_, i) => 128 + Math.round(110 * Math.sin(i / 3) * Math.abs(Math.sin(i / 900)) * (0.4 + 0.6 * Math.abs(Math.sin(i / 2300)))))
    void s.put('blobs', 'k', new Blob([bytes])).then(() => s.put('kv', fieldTakesKey('strip'), [{ key: 'k', ms: 12_000, heard: true }])).then(() => setStore(s))
  }, [])
  const [v, setV] = useState(WORDS)
  return store ? <VoiceField store={store} id="strip" label="Prayer" multiline value={v} onChange={setV} persist={false} toast={() => {}}
    attachRecording="ask" attachDefault={ticked} onSend={async () => {}} transcribe={async () => ({ text: '' })} /> : null
}

// `?cream` sets the field to the page's own cream and the line to a pale hairline, as the family, Us and Cofounders apps do.
const cream = new URLSearchParams(location.search).has('cream') ? { '--vf-field': '#FBF7F2', '--vf-line': '#E8E1D8' } as React.CSSProperties : undefined
createRoot(document.getElementById('root')!).render(<div className="vf-theme-dawn" style={cream}><Attached /></div>)
