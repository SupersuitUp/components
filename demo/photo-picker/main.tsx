// Every photo-picker state, live, in Maison Dawn and Maison Night: `npx vite demo/photo-picker`. Below 1024 px the
// picker takes its sheet form (4 columns); from 1024 px its dialog form (5 columns, and photos can be dropped on it).
// Nothing here touches a network. Every `send` is a fake: a timer that reports progress, then resolves or throws. The
// photos are drawn on a canvas in the page. Each fixed state picks its photos (and presses Send) by itself on load;
// the first picker is live: pick your own photos and send them to the fake.
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import '../../src/photo-picker/styles.css'
import '../../src/voice-field/styles.css'
import '../../src/app-shell/styles.css'
import { ShellSheet } from '../../src/app-shell/index.js'
import { compileTheme } from '../../src/theme/compile.ts'
import dawn from '../../themes/maison-dawn.theme.json'
import night from '../../themes/maison-night.theme.json'
import { PhotoPicker, type PhotoPickerProps, type SendPhoto } from '../../src/photo-picker/index.js'

const style = document.createElement('style')
style.textContent = compileTheme(dawn as never).css + compileTheme(night as never).css
  + '.demo-cells { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 520px), 1fr)); gap: 0 24px; align-items: start; }'
  + '.demo-panel { max-width: 560px; background: var(--popover, var(--card)); border: 1px solid var(--border); border-radius: 18px; overflow: hidden; }'
  // A phone's screen, 390 x 700, that keeps the shell's fixed sheet inside it (a transform makes it the sheet's frame).
  + '.demo-phone { position: relative; width: min(100%, 390px); height: 700px; transform: translateZ(0); overflow: hidden; border: 1px solid var(--border); border-radius: 28px; background: var(--muted); }'
  + '@media (min-width: 1024px) { .demo-phone { width: 100%; height: 640px; border-radius: 18px; } }'
  + '.demo-phone .ss-sheet { max-height: 92%; } .demo-phone .ss-sheet[data-form="dialog"] { max-height: 86%; }'
  + '.demo-moments { display: flex; flex-direction: column; gap: 0; margin: 0; padding: 0; border: 0; }'
  + '.demo-moments legend, .demo-label { padding: 0; margin: 8px 0 6px; font-size: 12px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--muted-foreground); }'
  + '.demo-moments label { display: flex; align-items: center; gap: 12px; min-height: 48px; border-bottom: 1px solid var(--border); font-size: 16px; }'
  + '.demo-moments label .demo-date { margin-left: auto; color: var(--muted-foreground); font-size: 14px; }'
  + '.demo-input { box-sizing: border-box; width: 100%; min-height: 48px; padding: 0 16px; border: 1px solid var(--input); border-radius: 16px; background: var(--field, #fff); color: var(--foreground); font: inherit; font-size: 16px; }'
  + '.demo-panel h2 { margin: 0; padding: 14px 16px 0; font: 26px/1.15 var(--font-display, serif); font-weight: 400; }'
document.head.appendChild(style)

// Photos drawn in the page: a sky, a sun and a hill, in a different light for each.
const LIGHTS = [['#f2b880', '#7a4a3a'], ['#9cc3d9', '#2b3b50'], ['#c9d6a3', '#4a5a32'], ['#e8c9d9', '#5a3a50'], ['#f4e3b5', '#8a6a2a'], ['#b8b0e0', '#3a3260']]
function photo(i: number, name = `IMG_${4100 + i}.jpg`): Promise<File> {
  const c = document.createElement('canvas')
  c.width = 480; c.height = 480
  const g = c.getContext('2d')!
  const [sky, ground] = LIGHTS[i % LIGHTS.length]
  const grad = g.createLinearGradient(0, 0, 0, 480)
  grad.addColorStop(0, sky); grad.addColorStop(1, '#ffffff')
  g.fillStyle = grad; g.fillRect(0, 0, 480, 480)
  g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.arc(120 + (i * 53) % 240, 140, 46, 0, Math.PI * 2); g.fill()
  g.fillStyle = ground; g.beginPath(); g.moveTo(0, 360); g.quadraticCurveTo(240, 250 + (i % 3) * 30, 480, 340); g.lineTo(480, 480); g.lineTo(0, 480); g.fill()
  return new Promise((res) => c.toBlob((b) => res(new File([b!], name, { type: 'image/jpeg' })), 'image/jpeg', 0.85))
}
const photos = (n: number, from = 0) => Promise.all(Array.from({ length: n }, (_, i) => photo(from + i)))
/** Bytes the browser cannot open as a picture: the picker's own decoder leaves it out. */
const broken = () => new File(['these bytes are not a photo'], 'IMG_4199.HEIC', { type: 'image/jpeg' })
const video = () => new File([new Uint8Array(2048)], 'Beach at dusk.mov', { type: 'video/quicktime' })
/** A real six-second clip (made with ffmpeg, 16 KB), so the browser can draw its poster frame and read its length. */
const clipUrl = new URL('./dusk.mp4', import.meta.url).href
async function clip(name: string, type: string): Promise<File> {
  const bytes = await (await fetch(clipUrl)).blob()
  return new File([bytes], name, { type })
}
/** The same clip as an iPhone often hands it over: a .MOV with no type at all. */
const typelessClip = () => clip('IMG_0042.MOV', '')
const notPhoto = () => new File(['%PDF-1.7'], 'Receipt.pdf', { type: 'application/pdf' })

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
/** A fake upload: progress in steps over `ms`, then done. */
async function upload(progress: (f: number) => void, ms: number) {
  for (let s = 1; s <= 5; s++) { await wait(ms / 5); progress(s / 5) }
}
/** Never resolves: a photo that stays at its progress, so the sending state can be seen. */
const forever = () => new Promise<void>(() => {})

/** The live picker's send: fails the third photo on its first try with the server's reason, sends it on the retry. */
const tried = new Set<string>()
const liveSend: SendPhoto = async (p, progress) => {
  await upload(progress, 900 + p.index * 150)
  if (p.index === 2 && !tried.has(p.key)) { tried.add(p.key); throw new Error('The album is full.') }
}

function input(root: HTMLElement) { return root.querySelector<HTMLInputElement>('.ss-photos-input')! }
function filesOf(list: File[]) { const dt = new DataTransfer(); for (const f of list) dt.items.add(f); return dt }
async function pick(root: HTMLElement, list: File[]) {
  const el = input(root)
  el.files = filesOf(list).files
  el.dispatchEvent(new Event('change', { bubbles: true }))
  // The picker checks each file with the browser's decoder before it shows; wait for the grid.
  for (let i = 0; i < 50 && !root.querySelector('.ss-photos-grid, .ss-photos-line'); i++) await wait(40)
}
async function press(root: HTMLElement, look: 'primary' | 'quiet') {
  await wait(60)
  root.querySelector<HTMLButtonElement>(`.ss-photos-button[data-look="${look}"]`)?.click()
}

/** One picker in a panel, put into its state on load by `play`. */
function Panel({ head, title = 'Add photos', play, ...props }: { head: string; title?: string; play?: (root: HTMLElement) => Promise<void> } & Partial<PhotoPickerProps>) {
  const ref = useRef<HTMLDivElement>(null)
  const [round, setRound] = useState(0)
  useEffect(() => { if (play && ref.current) void play(ref.current) }, [round]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div style={{ minWidth: 0 }}>
      <p style={{ margin: '22px 0 8px', fontWeight: 600, fontSize: 14 }}>
        {head}{play && <> <button type="button" onClick={() => setRound((r) => r + 1)} style={{ font: 'inherit', fontWeight: 400, fontSize: 13, color: 'var(--muted-foreground)', background: 'none', border: 0, textDecoration: 'underline', cursor: 'pointer', minHeight: 32 }}>Play again</button></>}
      </p>
      <div className="demo-panel" ref={ref}>
        <h2>{title}</h2>
        <PhotoPicker key={round} send={props.send ?? liveSend} onDone={() => setRound((r) => r + 1)} onCancel={() => setRound((r) => r + 1)} {...props} />
      </div>
    </div>
  )
}

function Fields() {
  const [justUs, setJustUs] = useState(true)
  return (
    <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: 44, fontSize: 16 }}>
      Just us
      <input type="checkbox" checked={justUs} onChange={(e) => setJustUs(e.target.checked)} style={{ width: 22, height: 22 }} />
    </label>
  )
}

/** The Us album's own fields, which pushed the Add button below the fold before 0.6.1: where to add, then a title, a
 *  date and a place for a new moment. Add stays held until the new moment has a title. */
const MOMENTS = [['A slow Saturday at the lake', 'Dec 1'], ['Dinner at home', 'Nov 24'], ['The farmers market', 'Nov 3']]
function AlbumFields({ title, setTitle }: { title: string; setTitle: (t: string) => void }) {
  const [to, setTo] = useState('new')
  const id = useId()
  return (
    <>
      <fieldset className="demo-moments">
        <legend>Add to</legend>
        {MOMENTS.map(([name, date]) => (
          <label key={name}><input type="radio" name={`${id}to`} checked={to === name} onChange={() => setTo(name)} /><span>{name}</span><span className="demo-date">{date}</span></label>
        ))}
        <label><input type="radio" name={`${id}to`} checked={to === 'new'} onChange={() => setTo('new')} /><span>New moment</span></label>
      </fieldset>
      {to === 'new' && <>
        <label className="demo-label" htmlFor={`${id}title`}>Title</label>
        <input id={`${id}title`} className="demo-input" placeholder="Name this moment" value={title} onChange={(e) => setTitle(e.target.value)} />
        <label className="demo-label" htmlFor={`${id}date`}>Date</label>
        <input id={`${id}date`} className="demo-input" type="date" defaultValue="2026-12-03" />
        <label className="demo-label" htmlFor={`${id}place`}>Place</label>
        <input id={`${id}place`} className="demo-input" placeholder="Optional" />
      </>}
    </>
  )
}

/** The shell's sheet (its dialog from 1024 px) inside a phone's screen, holding a picker whose fields are taller than
 *  the sheet: the action row (the line, the reason, Add) stays at the sheet's foot while the rest scrolls under it.
 *  Four tiles fill the phone row, so Add more sits beside the count line, and the clip's tile shows its play mark. */
function AlbumSheet() {
  const ref = useRef<HTMLDivElement>(null)
  const [title, setTitle] = useState('')
  useEffect(() => {
    void (async () => {
      for (let i = 0; i < 50 && !ref.current?.querySelector('.ss-photos-input'); i++) await wait(40)
      if (ref.current) await pick(ref.current, [...await photos(3, 1), await clip('Dusk.mp4', 'video/mp4')])
    })()
  }, [])
  return (
    <div style={{ minWidth: 0 }}>
      <p style={{ margin: '22px 0 8px', fontWeight: 600, fontSize: 14 }}>Sticky actions (0.6.1): the app's fields are taller than the sheet; Add stays in view</p>
      <div className="demo-phone" ref={ref}>
        <ShellSheet open title="Add photos and videos" onClose={() => {}}>
          <PhotoPicker send={liveSend} verb="Add" accept="image/*,video/*" caption={false}
            sendBlocked={title.trim() ? undefined : 'Name the new moment first.'}
            fields={<AlbumFields title={title} setTitle={setTitle} />} />
        </ShellSheet>
      </div>
    </div>
  )
}

function Band({ theme, children }: { theme: string; children?: ReactNode }) {
  return (
    <section className={theme} style={{ background: 'var(--background)', color: 'var(--foreground)', padding: '4px 16px 32px' }}>
      <div className="demo-cells">
        <Panel head="Live: pick your own photos (the third fails once, with the server's reason)" />
        <Panel head="1 Nothing picked" />
        <Panel head="2 Photos picked" play={async (r) => { await pick(r, await photos(3)) }} />
        <Panel head="3 Over the limit: 12 picked, 10 kept" play={async (r) => { await pick(r, await photos(12)) }} />
        <Panel head="5 Sending: 1 of 4 sent, three at once" play={async (r) => { await pick(r, await photos(4, 2)); await press(r, 'primary') }}
          send={async (p, progress) => { if (p.index === 0) return upload(progress, 200); progress([0.25, 0.6, 0.4][p.index - 1] ?? 0); return forever() }} />
        <Panel head="6 Some did not send, with the server's reason" play={async (r) => { await pick(r, await photos(4, 1)); await press(r, 'primary') }}
          send={async (p, progress) => { await upload(progress, 300); if (p.index % 2 === 1) throw new Error('The album is full.') }} />
        <Panel head="7 All sent" play={async (r) => { await pick(r, await photos(4, 3)); await press(r, 'primary') }}
          send={(_, progress) => upload(progress, 300)} />
        <Panel head="8 A photo could not be read" play={async (r) => { await pick(r, [...await photos(2, 4), broken()]) }} />
        <Panel head="Videos: accept image/* and video/*" accept="image/*,video/*" play={async (r) => { await pick(r, [await photo(5), video(), await photo(0)]) }} />
        <Panel head="A file outside accept is left out" play={async (r) => { await pick(r, [await photo(1), notPhoto()]) }} />
        <Panel head="Send held off with the app's reason (sendBlocked)" title="Add to the album" verb="Add" sendBlocked="Pick a moment first." play={async (r) => { await pick(r, await photos(3, 1)) }} />
        <Panel head="A video with no type (an iPhone .MOV), and a poster frame with its length" accept="image/*,video/*" play={async (r) => { await pick(r, [await photo(2), await typelessClip(), await clip('Dusk.mp4', 'video/mp4')]) }} />
        <Panel head="No caption, and the app's own fields" title="Add to the album" caption={false} fields={<Fields />} verb="Add" play={async (r) => { await pick(r, await photos(3, 2)) }} />
        {children}
      </div>
    </section>
  )
}

// The caption is the voice field. Since 0.6.0 it takes the brand theme's colours, so the Night band carries only
// theme-maison-night (no vf-theme-night): its caption box must still be dark.
// State 4 (focus on remove) and state 10 (the desktop drop area) need a focus and a drag, so they are drawn once, in
// Maison Dawn: the page can hold only one focus.
const focusRemove = async (r: HTMLElement) => {
  await pick(r, await photos(3))
  await wait(400)
  r.querySelectorAll<HTMLButtonElement>('.ss-photos-remove')[1]?.focus({ preventScroll: true })
}
const dragOver = async (r: HTMLElement) => {
  const dt = filesOf(await photos(3))
  r.querySelector('.ss-photos')?.dispatchEvent(new DragEvent('dragenter', { bubbles: true, cancelable: true, dataTransfer: dt }))
}

function App() {
  return (
    <>
      <Band theme="theme-maison-dawn vf-theme-dawn">
        <AlbumSheet />
        <Panel head="4 Focus on remove: Remove photo 2" play={focusRemove} />
        <Panel head="10 Desktop, three photos dragged over (from 1024 px)" play={dragOver} />
      </Band>
      <Band theme="theme-maison-night">
        <AlbumSheet />
        <Panel head="Night caption: a typed caption, brand theme only" play={async (r) => {
          await pick(r, await photos(2, 3))
          const box = r.querySelector<HTMLTextAreaElement>('.ss-photos-caption textarea, .ss-photos-caption input')
          if (box) { const set = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(box), 'value')!.set!; set.call(box, 'Dusk at the lake'); box.dispatchEvent(new Event('input', { bubbles: true })) }
        }} />
      </Band>
    </>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
