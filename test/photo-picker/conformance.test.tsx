// THE PHOTO PICKER'S APPROVED STATES (spec approved 2026-12-02, every open-question recommendation taken), each in both
// Maison themes: nothing picked, photos picked, over the limit, focus on remove, sending, some did not send, all sent,
// a photo that could not be read, kept on this phone (NOT in version 1), and the desktop drop area. Plus the rules:
// the caption is the library's voice field; uploading is the app's (an async send per photo, which reports progress);
// three photos send at once; only failed photos are sent again, each with the same key on every try; max is 10 by
// default and an app may change it (max={1} is one larger preview with Retake); the input is visually hidden, never
// display: none; every tap target is at least 44 px.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PhotoPicker, defaultPhotoPickerWords, readyPhoto, canRead, accepts, isVideo, videoPoster, videoLength, type PhotoToSend, type SendPhoto, type VideoPoster } from '../../src/photo-picker/index.js'
import { memoryStore } from '../../src/voice-field/index.js'
import { AppShell } from '../../src/app-shell/index.js'

const css = readFileSync(resolve(__dirname, '../../src/photo-picker/styles.css'), 'utf8')
const rule = (sel: string) => { const i = css.indexOf(`${sel} {`); expect(i, `${sel} is in styles.css`).toBeGreaterThan(-1); return css.slice(i, css.indexOf('}', i)) }
afterEach(() => { vi.unstubAllGlobals() })
beforeEach(() => { keyN = 0 })

function windowWidth(px: number) {
  vi.stubGlobal('matchMedia', (q: string) => {
    const m = /min-width:\s*(\d+)px/.exec(q)
    return { matches: m ? px >= Number(m[1]) : false, media: q, addEventListener() {}, removeEventListener() {} }
  })
}

const photo = (n: number, type = 'image/jpeg') => new File([`p${n}`], `p${n}.${type.split('/')[1]}`, { type })
const photos = (k: number) => Array.from({ length: k }, (_, i) => photo(i + 1))

/** A send the test resolves or rejects by hand, one call at a time. */
function manualSend() {
  const calls: { photo: PhotoToSend; progress: (f: number) => void; ok: () => void; fail: () => void }[] = []
  const send: SendPhoto = (p, progress) => new Promise<void>((res, rej) => {
    calls.push({ photo: p, progress, ok: () => res(), fail: () => rej(new Error('offline')) })
  })
  return { calls, send: vi.fn(send) }
}

let keyN = 0
const picker = (p: Partial<Parameters<typeof PhotoPicker>[0]> = {}) => (
  <PhotoPicker send={async () => {}} voice={{ store: memoryStore(), id: 'photo-caption' }} newKey={() => `k${++keyN}`} prepare={async (f) => f} {...p} />
)
const input = () => document.querySelector('input[type="file"]') as HTMLInputElement
async function pick(files: File[]) {
  await act(async () => { fireEvent.change(input(), { target: { files } }) })
}
const line = () => document.querySelector('.ss-photos-line') as HTMLElement

describe.each(['theme-maison-dawn', 'theme-maison-night'])('%s', (theme) => {
  it('1. nothing picked: the Add photos button and the hint; the input takes several images and is visually hidden, never display: none', () => {
    render(<div className={theme}>{picker()}</div>)
    const add = screen.getByRole('button', { name: 'Add photos' })
    expect(screen.getByText('Pick up to 10 at a time.')).toBeInTheDocument()
    const el = input()
    expect(el.accept).toBe('image/*')
    expect(el.multiple).toBe(true)
    expect(el.style.display).not.toBe('none')
    expect(el.className).toContain('ss-photos-input')
    expect(rule('.ss-photos-input')).not.toMatch(/display: none/)
    expect(rule('.ss-photos-input')).toMatch(/clip/)
    const click = vi.spyOn(el, 'click')
    fireEvent.click(add)
    expect(click).toHaveBeenCalled()
    expect(rule('.ss-photos-add')).toMatch(/min-height: 56px/)
    expect(screen.queryByRole('list')).toBeNull()
  })

  it('2. photos picked: the grid, a remove button on each, Add more, the count line, the caption voice field, Cancel and Send; a second pick adds', async () => {
    const onCancel = vi.fn()
    render(<div className={theme}>{picker({ onCancel })}</div>)
    await pick(photos(2))
    await pick([photo(3)])
    const grid = screen.getByRole('list', { name: 'Chosen photos' })
    expect(grid.tagName).toBe('UL')
    expect(within(grid).getAllByRole('img').map((i) => i.getAttribute('alt'))).toEqual(['Photo 1', 'Photo 2', 'Photo 3'])
    for (const n of [1, 2, 3]) expect(screen.getByRole('button', { name: `Remove photo ${n}` })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add more' })).toBeInTheDocument()
    expect(line()).toHaveTextContent('3 photos')
    expect(line().getAttribute('aria-live')).toBe('polite')
    // The caption is the library's voice field.
    const caption = screen.getByPlaceholderText('Add a caption, if you want')
    expect(caption.closest('[data-voice-field]')).not.toBeNull()
    expect(screen.getByRole('button', { name: 'Send 3 photos' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(rule('.ss-photos-remove')).toMatch(/width: 44px/)
    expect(rule('.ss-photos-remove')).toMatch(/height: 44px/)
    expect(rule('.ss-photos-grid')).toMatch(/grid-template-columns: repeat\(4, minmax\(0, 1fr\)\)/)
    expect(rule('.ss-photos-grid')).toMatch(/gap: 8px/)
    expect(rule('.ss-photos-thumb')).toMatch(/border-radius: 12px/)
    expect(rule('.ss-photos-thumb img')).toMatch(/object-fit: cover/)
    expect(rule('.ss-photos-button')).toMatch(/min-height: 48px/)
  })

  it('3. over the limit: ten kept in the order picked, "2 left out: 10 at a time." in destructive, no Add more', async () => {
    render(<div className={theme}>{picker()}</div>)
    await pick(photos(12))
    const imgs = within(screen.getByRole('list', { name: 'Chosen photos' })).getAllByRole('img')
    expect(imgs).toHaveLength(10)
    expect(line()).toHaveTextContent('2 left out: 10 at a time.')
    expect(line().dataset.tone).toBe('destructive')
    expect(screen.queryByRole('button', { name: 'Add more' })).toBeNull()
    expect(rule('.ss-photos-line[data-tone="destructive"]')).toMatch(/var\(--destructive/)
  })

  it('4. focus on remove: "Remove photo 2"; after a remove focus goes to the next photo\'s remove, then to Add more; the last one goes back to state 1', async () => {
    render(<div className={theme}>{picker()}</div>)
    await pick(photos(3))
    fireEvent.click(screen.getByRole('button', { name: 'Remove photo 2' }))
    // Photo 3 is now photo 2.
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Remove photo 2' }))
    expect(line()).toHaveTextContent('2 photos')
    fireEvent.click(screen.getByRole('button', { name: 'Remove photo 2' }))
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Add more' }))
    expect(line()).toHaveTextContent('1 photo')
    fireEvent.click(screen.getByRole('button', { name: 'Remove photo 1' }))
    expect(screen.queryByRole('list')).toBeNull()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Add photos' }))
    expect(rule('.ss-photos-remove:focus-visible .ss-photos-x')).toMatch(/outline: 2px solid var\(--ring/)
  })

  it('5. sending: no remove buttons, a strip on each photo, three at once, "1 of 4 sent", "Keep this open until it finishes."; it cannot be closed', async () => {
    const m = manualSend()
    const onBusy = vi.fn()
    const outerKey = vi.fn()
    render(<div className={theme} onKeyDown={outerKey}>{picker({ send: m.send, onBusyChange: onBusy })}</div>)
    await pick(photos(4))
    fireEvent.change(screen.getByPlaceholderText('Add a caption, if you want'), { target: { value: 'At the lake' } })
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Send 4 photos' })) })
    expect(m.send).toHaveBeenCalledTimes(3)
    expect(m.calls[0].photo).toMatchObject({ key: 'k1', index: 0, caption: 'At the lake', name: 'p1.jpeg' })
    expect(onBusy).toHaveBeenLastCalledWith(true)
    expect(screen.queryByRole('button', { name: /Remove photo/ })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Add more' })).toBeNull()
    const status = screen.getByRole('button', { name: '0 of 4 sent' })
    expect(status).toBeDisabled()
    expect(screen.getByText('Keep this open until it finishes.')).toBeInTheDocument()
    const strips = [...document.querySelectorAll('.ss-photos-strip')] as HTMLElement[]
    expect(strips).toHaveLength(4)
    expect(strips[1].textContent).toBe('Photo 2, Sending')
    // Progress is the app's to report.
    act(() => { m.calls[0].progress(0.5) })
    expect((strips[0].querySelector('.ss-photos-progress > span') as HTMLElement).style.width).toBe('50%')
    await act(async () => { m.calls[0].ok() })
    expect(screen.getByRole('button', { name: '1 of 4 sent' })).toBeInTheDocument()
    expect(m.send).toHaveBeenCalledTimes(4)
    expect(document.querySelectorAll('.ss-photos-strip')[0].textContent).toBe('Photo 1, Sent')
    // Escape does not reach the sheet while sending, and leaving the page asks first.
    fireEvent.keyDown(screen.getByRole('button', { name: '1 of 4 sent' }), { key: 'Escape' })
    expect(outerKey).not.toHaveBeenCalled()
    const leave = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(leave)
    expect(leave.defaultPrevented).toBe(true)
    expect(rule('.ss-photos-strip')).toMatch(/height: 22px/)
    expect(rule('.ss-photos-progress')).toMatch(/height: 3px/)
  })

  it('6. some did not send: "Sent" or "Not sent" on each, "2 did not send. The rest are in.", Done and "Try 2 again", which sends only those, with the same keys', async () => {
    const m = manualSend()
    render(<div className={theme}>{picker({ send: m.send })}</div>)
    await pick(photos(4))
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Send 4 photos' })) })
    await act(async () => { m.calls[0].ok(); m.calls[1].fail(); m.calls[2].ok() })
    await act(async () => { m.calls[3].fail() })
    expect(screen.getByRole('alert')).toHaveTextContent('2 did not send. The rest are in.')
    const strips = [...document.querySelectorAll('.ss-photos-strip')].map((s) => s.textContent)
    expect(strips).toEqual(['Photo 1, Sent', 'Photo 2, Not sent', 'Photo 3, Sent', 'Photo 4, Not sent'])
    expect(screen.getByRole('button', { name: 'Done' })).toBeInTheDocument()
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Try 2 again' })) })
    expect(m.send).toHaveBeenCalledTimes(6)
    expect(m.calls.slice(4).map((c) => c.photo.key)).toEqual(['k2', 'k4'])
    await act(async () => { m.calls[4].ok(); m.calls[5].ok() })
    expect(line()).toHaveTextContent('Sent 4 photos.')
  })

  it('7. all sent: "Sent 4 photos." and Done; the picker waits for Done, never closing on its own', async () => {
    const onDone = vi.fn()
    const onBusy = vi.fn()
    render(<div className={theme}>{picker({ onDone, onBusyChange: onBusy })}</div>)
    await pick(photos(4))
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Send 4 photos' })) })
    await waitFor(() => expect(line()).toHaveTextContent('Sent 4 photos.'))
    expect(onBusy).toHaveBeenLastCalledWith(false)
    expect(onDone).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Done' }))
    expect(onDone).toHaveBeenCalledTimes(1)
  })

  it('8. a photo that could not be read is left out, the line says so, the rest stay picked', async () => {
    const decode = async (f: File) => f.name !== 'p2.jpeg'
    render(<div className={theme}>{picker({ decode })}</div>)
    await pick(photos(3))
    expect(within(screen.getByRole('list', { name: 'Chosen photos' })).getAllByRole('img')).toHaveLength(2)
    expect(line()).toHaveTextContent('1 photo could not be read, so it was left out.')
    // More than one uses the plural.
    expect(defaultPhotoPickerWords.unreadable(2)).toBe('2 photos could not be read, so they were left out.')
  })

  it('9. kept on this phone is not in version 1: a dropped connection is a failure that can be tried again', async () => {
    const m = manualSend()
    render(<div className={theme}>{picker({ send: m.send })}</div>)
    await pick(photos(1))
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Send 1 photo' })) })
    await act(async () => { m.calls[0].fail() })
    expect(screen.getByRole('alert')).toHaveTextContent('1 did not send.')
    expect(screen.getByRole('button', { name: 'Try 1 again' })).toBeInTheDocument()
    expect(JSON.stringify(Object.keys(defaultPhotoPickerWords))).not.toMatch(/saved|offline|kept/i)
  })

  it('10. desktop, photos dragged over: a dashed drop area, "Drop to add 3 photos"; dropped images are added, other files are counted out; 5 columns', async () => {
    windowWidth(1440)
    const { container } = render(<div className={theme}><AppShell appName="Us" tiles={[]}>{picker()}</AppShell></div>)
    const root = container.querySelector('.ss-photos') as HTMLElement
    expect(root.dataset.form).toBe('dialog')
    const files = [photo(1), photo(2), new File(['t'], 'notes.txt', { type: 'text/plain' })]
    const dataTransfer = { types: ['Files'], items: files.map((f) => ({ kind: 'file', type: f.type })), files }
    fireEvent.dragEnter(root, { dataTransfer })
    expect(screen.getByText('Drop to add 3 photos')).toBeInTheDocument()
    expect(screen.getByText('Or choose photos from this computer. Up to 10 at a time.')).toBeInTheDocument()
    await act(async () => { fireEvent.drop(root, { dataTransfer }) })
    expect(screen.queryByText('Drop to add 3 photos')).toBeNull()
    expect(within(screen.getByRole('list', { name: 'Chosen photos' })).getAllByRole('img')).toHaveLength(2)
    expect(line()).toHaveTextContent('1 file was not a photo, so it was left out.')
    expect(rule('.ss-photos[data-form="dialog"] .ss-photos-grid')).toMatch(/grid-template-columns: repeat\(5, minmax\(0, 1fr\)\)/)
    expect(rule('.ss-photos-drop')).toMatch(/2px dashed var\(--accent-ink/)
    expect(rule('.ss-photos-drop')).toMatch(/min-height: 180px/)
    // The drop area is drawn 8 px inside the part, so the part holds 180 + 16 px while it shows. With nothing picked
    // the part is shorter than that, and the area ran out of the dialog's foot (seen in the demo at 1440 px).
    expect(rule('.ss-photos:has(> .ss-photos-drop)')).toMatch(/min-height: 196px/)
  })
})

describe('the rules', () => {
  it('max is 10 by default, and an app may change it', async () => {
    render(picker({ max: 4 }))
    expect(screen.getByText('Pick up to 4 at a time.')).toBeInTheDocument()
    await pick(photos(6))
    expect(line()).toHaveTextContent('2 left out: 4 at a time.')
  })

  it('max={1}: one larger preview and Retake, which replaces it', async () => {
    render(picker({ max: 1 }))
    await pick([photo(1)])
    const grid = screen.getByRole('list', { name: 'Chosen photos' })
    expect(grid.dataset.single).toBe('')
    const retake = screen.getByRole('button', { name: 'Retake' })
    const click = vi.spyOn(input(), 'click')
    fireEvent.click(retake)
    expect(click).toHaveBeenCalled()
    await pick([photo(2)])
    expect(within(screen.getByRole('list', { name: 'Chosen photos' })).getAllByRole('img')).toHaveLength(1)
    expect(screen.getByRole('button', { name: 'Send 1 photo' })).toBeInTheDocument()
    expect(screen.queryByText(/left out/)).toBeNull()
    expect(rule('.ss-photos-retake')).toMatch(/min-height: 44px/)
  })

  it('the app gives the verb', async () => {
    render(picker({ verb: 'Share' }))
    await pick(photos(2))
    expect(screen.getByRole('button', { name: 'Share 2 photos' })).toBeInTheDocument()
  })

  it('each photo is made ready before it sends; a small JPEG is sent as it is', async () => {
    const small = photo(1)
    expect(await readyPhoto(small)).toBe(small)
    const sent: PhotoToSend[] = []
    const made: Blob[] = []
    const prepare = vi.fn(async (f: File) => { const b = new Blob([f.name, '-ready'], { type: 'image/jpeg' }); made.push(b); return b })
    render(picker({ prepare, send: async (p) => { sent.push(p) } }))
    await pick([photo(1, 'image/png')])
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Send 1 photo' })) })
    await waitFor(() => expect(sent).toHaveLength(1))
    expect(prepare).toHaveBeenCalledTimes(1)
    expect(sent[0].file).toBe(made[0])
  })

  it('the words: plain, "did not", never "didn\'t"', () => {
    const w = defaultPhotoPickerWords
    expect(w.count(1)).toBe('1 photo')
    expect(w.count(3)).toBe('3 photos')
    expect(w.send('Send', 1)).toBe('Send 1 photo')
    expect(w.failed(2)).toBe('2 did not send. The rest are in.')
    expect(w.retry(2)).toBe('Try 2 again')
    expect(w.notPhotos(2)).toBe('2 files were not photos, so they were left out.')
    for (const v of Object.values(w)) {
      const s = typeof v === 'function' ? String(v('Send', 2)) + String((v as (n: number) => string)(2)) : v
      expect(s).not.toMatch(/n't/)
    }
  })

  it('every colour is a theme role; every tap target is at least 44 px', () => {
    for (const role of ['--popover', '--card', '--input', '--foreground', '--muted-foreground', '--accent-ink', '--destructive', '--primary', '--primary-foreground', '--ring']) {
      expect(css, role).toContain(`var(${role}`)
    }
    expect(rule('.ss-photos-more')).toMatch(/1\.5px dashed var\(--input/)
  })
})

describe('Changed 2026-12-03: the gaps found moving the First Years and Us templates', () => {
  it('a. caption={false}: no caption field, no voice needed, and each photo sends with an empty caption', async () => {
    const sent: PhotoToSend[] = []
    render(<PhotoPicker caption={false} send={async (p) => { sent.push(p) }} prepare={async (f) => f} />)
    await pick(photos(2))
    expect(screen.queryByRole('textbox', { name: 'Caption' })).toBeNull()
    expect(document.querySelector('.ss-photos-caption')).toBeNull()
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Send 2 photos' })) })
    await waitFor(() => expect(sent).toHaveLength(2))
    expect(sent.map((p) => p.caption)).toEqual(['', ''])
  })

  it('a. the caption stays on by default, and works with no voice given', async () => {
    render(<PhotoPicker send={async () => {}} />)
    await pick(photos(1))
    expect(screen.getByRole('textbox', { name: 'Caption' })).toBeInTheDocument()
  })

  it('b. the server\'s reason: an Error\'s message shows on the status line after the default words, and on its photo', async () => {
    const send: SendPhoto = async (p) => { if (p.index === 1) throw new Error('The album is full.') }
    render(picker({ send }))
    await pick(photos(3))
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Send 3 photos' })) })
    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument())
    expect(screen.getByRole('alert')).toHaveTextContent('1 did not send. The rest are in. The album is full.')
    const strips = [...document.querySelectorAll('.ss-photos-strip')] as HTMLElement[]
    expect(strips.map((s) => s.textContent)).toEqual(['Photo 1, Sent', 'Photo 2, Not sent', 'Photo 3, Sent'])
    expect(strips[1].getAttribute('title')).toBe('The album is full.')
  })

  it('b. two photos with one reason say it once; no message, or a throw that is not an Error, keeps the default words', async () => {
    const send: SendPhoto = async (p) => {
      if (p.index === 0) throw new Error('Too big.')
      if (p.index === 1) throw new Error('Too big.')
      if (p.index === 2) throw new Error('')
      throw 'nope'
    }
    render(picker({ send }))
    await pick(photos(4))
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Send 4 photos' })) })
    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument())
    expect(screen.getByRole('alert').textContent).toBe('4 did not send. The rest are in. Too big.')
    const strips = [...document.querySelectorAll('.ss-photos-strip')] as HTMLElement[]
    expect(strips.map((s) => s.getAttribute('title'))).toEqual(['Too big.', 'Too big.', null, null])
  })

  it('c. accept: photos only by default (a video is counted out); an app may take videos too, shown by name', async () => {
    const video = new File(['v'], 'first-steps.mov', { type: 'video/quicktime' })
    const decode = vi.fn(async () => true)
    const { unmount } = render(picker({ decode }))
    expect(input().accept).toBe('image/*')
    await pick([photo(1), video])
    expect(line()).toHaveTextContent('1 file was not a photo, so it was left out.')
    unmount()
    decode.mockClear()

    const sent: PhotoToSend[] = []
    render(picker({ accept: 'image/*,video/*', decode, send: async (p) => { sent.push(p) } }))
    expect(input().accept).toBe('image/*,video/*')
    await pick([photo(1), video])
    const grid = screen.getByRole('list', { name: 'Chosen photos' })
    expect(within(grid).getAllByRole('img').map((i) => i.getAttribute('aria-label') ?? i.getAttribute('alt'))).toEqual(['Photo 1', 'Video 2'])
    expect(within(grid).getByText('first-steps.mov')).toBeInTheDocument()
    expect(decode).toHaveBeenCalledTimes(2)
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Send 2 photos' })) })
    await waitFor(() => expect(sent).toHaveLength(2))
    expect(sent[1].file).toBe(video)
    expect(await readyPhoto(video)).toBe(video)
  })

  it('c. a file type outside accept is counted out, whatever its kind; an extension in accept matches by name', async () => {
    render(picker({ accept: 'image/jpeg,.heic' }))
    await pick([photo(1), photo(2, 'image/png'), new File(['h'], 'IMG_1.HEIC', { type: '' })])
    expect(within(screen.getByRole('list', { name: 'Chosen photos' })).getAllByRole('img')).toHaveLength(2)
    expect(line()).toHaveTextContent('1 file was not a photo, so it was left out.')
  })

  it('d. capture: a hint to open the camera first; none by default', () => {
    const { unmount } = render(picker())
    expect(input().hasAttribute('capture')).toBe(false)
    unmount()
    render(picker({ capture: 'environment', max: 1 }))
    expect(input().getAttribute('capture')).toBe('environment')
  })

  it('e. fields: the app\'s own fields sit under the caption, above the buttons, once photos are picked', async () => {
    render(picker({ fields: <label><input type="checkbox" /> Just us</label> }))
    expect(screen.queryByRole('checkbox', { name: 'Just us' })).toBeNull()
    await pick(photos(1))
    const box = screen.getByRole('checkbox', { name: 'Just us' })
    const fields = box.closest('.ss-photos-fields') as HTMLElement
    expect(fields).not.toBeNull()
    expect(fields.previousElementSibling?.className).toBe('ss-photos-caption')
    // Since 0.6.1 the buttons sit in the sticky action row, right after the app's fields.
    expect(fields.nextElementSibling?.className).toBe('ss-photos-actions')
    expect(fields.nextElementSibling?.querySelector('.ss-photos-buttons')).not.toBeNull()
  })
})

describe('Changed 2026-12-03 (0.6.0): what the Us album upload sheet needs', () => {
  it('f. sendBlocked: Send is held off with the reason beside it; it stays focusable and says why; clearing it lets Send go', async () => {
    const send = vi.fn(async () => {})
    const { rerender } = render(picker({ send, sendBlocked: 'Pick a moment first.' }))
    await pick(photos(2))
    const button = screen.getByRole('button', { name: 'Send 2 photos' })
    expect(button.getAttribute('aria-disabled')).toBe('true')
    expect(button.hasAttribute('disabled')).toBe(false)
    const reason = screen.getByText('Pick a moment first.')
    expect(reason.className).toBe('ss-photos-blocked')
    expect(button.getAttribute('aria-describedby')).toBe(reason.id)
    // The reason sits with the buttons, straight above them.
    expect(reason.nextElementSibling?.className).toBe('ss-photos-buttons')
    await act(async () => { fireEvent.click(button) })
    expect(send).not.toHaveBeenCalled()
    expect(rule('.ss-photos-button[aria-disabled="true"]')).toMatch(/cursor: not-allowed/)
    // An empty reason does not hold it.
    rerender(picker({ send, sendBlocked: '' }))
    expect(screen.queryByText('Pick a moment first.')).toBeNull()
    expect(screen.getByRole('button', { name: 'Send 2 photos' }).hasAttribute('aria-disabled')).toBe(false)
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Send 2 photos' })) })
    await waitFor(() => expect(send).toHaveBeenCalledTimes(2))
  })

  it('f. sendBlocked holds Try again too, and is not shown before anything is picked', async () => {
    const m = manualSend()
    const { rerender } = render(picker({ send: m.send }))
    expect(screen.queryByText('Not yet.')).toBeNull()
    await pick(photos(1))
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Send 1 photo' })) })
    await act(async () => { m.calls[0].fail() })
    rerender(picker({ send: m.send, sendBlocked: 'Not yet.' }))
    const retry = screen.getByRole('button', { name: 'Try 1 again' })
    expect(retry.getAttribute('aria-disabled')).toBe('true')
    await act(async () => { fireEvent.click(retry) })
    expect(m.send).toHaveBeenCalledTimes(1)
    expect(screen.getByText('Not yet.')).toBeInTheDocument()
  })

  it('g. onChange: told the picked files on every add, remove, over-limit trim and retake, in grid order; never for a send', async () => {
    const onChange = vi.fn()
    render(picker({ onChange, max: 3 }))
    expect(onChange).not.toHaveBeenCalled()
    await pick(photos(2))
    expect(onChange).toHaveBeenLastCalledWith([expect.objectContaining({ name: 'p1.jpeg' }), expect.objectContaining({ name: 'p2.jpeg' })])
    await pick([photo(3), photo(4)])
    // Over the limit: only the three kept.
    expect(onChange.mock.lastCall![0].map((f: File) => f.name)).toEqual(['p1.jpeg', 'p2.jpeg', 'p3.jpeg'])
    fireEvent.click(screen.getByRole('button', { name: 'Remove photo 1' }))
    expect(onChange.mock.lastCall![0].map((f: File) => f.name)).toEqual(['p2.jpeg', 'p3.jpeg'])
    const calls = onChange.mock.calls.length
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Send 2 photos' })) })
    await waitFor(() => expect(line()).toHaveTextContent('Sent 2 photos.'))
    expect(onChange).toHaveBeenCalledTimes(calls)
  })

  it('g. onChange with max={1}: Retake replaces the file; a removed last photo reports an empty list', async () => {
    const onChange = vi.fn()
    const { unmount } = render(picker({ onChange, max: 1 }))
    await pick([photo(1)])
    await pick([photo(2)])
    expect(onChange.mock.calls.map((c) => c[0].map((f: File) => f.name))).toEqual([['p1.jpeg'], ['p2.jpeg']])
    unmount()
    onChange.mockClear()
    render(picker({ onChange }))
    await pick([photo(1)])
    fireEvent.click(screen.getByRole('button', { name: 'Remove photo 1' }))
    expect(onChange).toHaveBeenLastCalledWith([])
  })

  it('h. a video with no type (as an iPhone gives it) is known by its extension: taken by video/*, never decoded as a photo, shown as a video', async () => {
    for (const name of ['IMG_0001.MOV', 'clip.mp4', 'a.m4v', 'b.hevc', 'c.webm', 'd.3gp']) {
      expect(isVideo(new File(['v'], name, { type: '' })), name).toBe(true)
    }
    expect(isVideo(new File(['v'], 'IMG_0001.HEIC', { type: '' }))).toBe(false)
    expect(isVideo(new File(['v'], 'x.mov', { type: 'video/quicktime' }))).toBe(true)
    const typeless = new File(['v'], 'IMG_0001.MOV', { type: '' })
    expect(accepts(typeless, 'image/*,video/*')).toBe(true)
    expect(accepts(typeless, 'image/*')).toBe(false)
    expect(accepts(typeless, 'video/quicktime')).toBe(true)
    expect(accepts(typeless, 'video/mp4')).toBe(false)
    // A video is not handed to the photo decoder, which would call it broken.
    vi.stubGlobal('createImageBitmap', vi.fn(async () => { throw new Error('not a picture') }))
    expect(await canRead(typeless)).toBe(true)

    const sent: PhotoToSend[] = []
    render(picker({ accept: 'image/*,video/*', decode: canRead, poster: async () => ({}), send: async (p) => { sent.push(p) } }))
    await pick([typeless])
    const grid = screen.getByRole('list', { name: 'Chosen photos' })
    expect(within(grid).getByRole('img', { name: 'Video 1' })).toBeInTheDocument()
    expect(grid.querySelector('img')).toBeNull()
    expect(within(grid).getByText('IMG_0001.MOV')).toBeInTheDocument()
    expect(line()).toHaveTextContent('1 photo')
    // Sent as it is, with the type its extension names, so the app's upload says what it is.
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Send 1 photo' })) })
    await waitFor(() => expect(sent).toHaveLength(1))
    expect(sent[0].file.type).toBe('video/quicktime')
    expect(sent[0].name).toBe('IMG_0001.MOV')
    // With photos only, a typeless video is counted out as not a photo, not as unreadable.
    cleanup()
    const decode = vi.fn(async () => true)
    render(picker({ decode }))
    await pick([photo(1), typeless])
    expect(line()).toHaveTextContent('1 file was not a photo, so it was left out.')
    expect(decode).toHaveBeenCalledTimes(1)
  })

  it('i. a video tile shows a poster frame and its length when the browser draws one; until then, and when it cannot, the icon and the name', async () => {
    let finish: (p: VideoPoster) => void = () => {}
    const poster = vi.fn(() => new Promise<VideoPoster>((res) => { finish = res }))
    const video = new File(['v'], 'Beach.mov', { type: 'video/quicktime' })
    render(picker({ accept: 'image/*,video/*', poster }))
    await pick([video, photo(2)])
    // Picking is not held up: the grid is there before any frame.
    const tile = screen.getByRole('img', { name: 'Video 1' })
    expect(within(tile).getByText('Beach.mov')).toBeInTheDocument()
    expect(poster).toHaveBeenCalledTimes(1)
    expect(poster.mock.calls[0][0]).toBe(video)
    await act(async () => { finish({ url: 'data:image/jpeg;base64,AAAA', seconds: 72.4 }) })
    const framed = screen.getByRole('img', { name: 'Video 1, 1:12' })
    const frame = framed.querySelector('img') as HTMLImageElement
    expect(frame.getAttribute('src')).toBe('data:image/jpeg;base64,AAAA')
    expect(frame.getAttribute('alt')).toBe('')
    expect(within(framed).queryByText('Beach.mov')).toBeNull()
    expect(within(framed).getByText('1:12')).toBeInTheDocument()
    expect(rule('.ss-photos-video img')).toMatch(/object-fit: cover/)
  })

  it('i. no frame but a length: the icon, the name and the length; a poster that throws changes nothing', async () => {
    render(picker({ accept: 'video/*', poster: async (f) => (f.name === 'a.mov' ? { seconds: 5 } : Promise.reject(new Error('no'))) }))
    await pick([new File(['v'], 'a.mov', { type: 'video/quicktime' }), new File(['v'], 'b.mov', { type: 'video/quicktime' })])
    await waitFor(() => expect(screen.getByRole('img', { name: 'Video 1, 0:05' })).toBeInTheDocument())
    expect(within(screen.getByRole('img', { name: 'Video 1, 0:05' })).getByText('a.mov')).toBeInTheDocument()
    expect(within(screen.getByRole('img', { name: 'Video 2' })).getByText('b.mov')).toBeInTheDocument()
  })

  it('i. the default poster falls back on its own: where the browser cannot load the video it resolves with nothing, by the timeout', async () => {
    vi.useFakeTimers()
    try {
      const got = videoPoster(new File(['v'], 'a.mov', { type: 'video/quicktime' }), { timeoutMs: 500 })
      await vi.advanceTimersByTimeAsync(600)
      expect(await got).toEqual({})
    } finally { vi.useRealTimers() }
    expect(videoLength(5)).toBe('0:05')
    expect(videoLength(72.4)).toBe('1:12')
    expect(videoLength(3725)).toBe('1:02:05')
  })

  it('j. the caption follows the brand theme (Maison Night draws it dark), and keeps the voice field\'s own theme when no brand theme is set', () => {
    const caption = rule('.ss-photos-caption')
    for (const [vf, role] of [['field', 'field'], ['card', 'card'], ['text', 'foreground'], ['mute', 'muted-foreground'], ['placeholder', 'placeholder'], ['border', 'input'], ['line', 'border'], ['accent', 'ring'], ['filled', 'primary'], ['on-filled', 'primary-foreground']]) {
      expect(caption, vf).toContain(`--vf-${vf}: var(--${role}, var(--ss-vf-${vf}))`)
      expect(rule('.ss-photos'), vf).toContain(`--ss-vf-${vf}: var(--vf-${vf})`)
    }
  })
})

describe('Changed 2026-12-03 (sticky actions, 0.6.1): the buttons stay in view on a phone', () => {
  const actions = () => document.querySelector('.ss-photos-actions') as HTMLElement
  const inGrid = () => screen.getByRole('list', { name: 'Chosen photos' }).querySelector('.ss-photos-more')

  it('k. the status line, the reason Send is held and the buttons are one action row, the part\'s last child, under the caption and the fields', async () => {
    render(picker({ sendBlocked: 'Pick a moment first.', fields: <label><input type="checkbox" /> Just us</label> }))
    await pick(photos(2))
    const row = actions()
    expect(row).not.toBeNull()
    expect(row.parentElement?.lastElementChild).toBe(row)
    expect(row.previousElementSibling?.className).toBe('ss-photos-fields')
    expect(row.contains(line())).toBe(true)
    expect(row.contains(screen.getByText('Pick a moment first.'))).toBe(true)
    expect(row.contains(screen.getByRole('button', { name: 'Send 2 photos' }))).toBe(true)
    expect(row.contains(screen.getByRole('button', { name: 'Cancel' }))).toBe(true)
    // The line still speaks for itself, and a failure is still an alert.
    expect(line().getAttribute('aria-live')).toBe('polite')
  })

  it('k. the action row is there while sending, after a failure and when all are sent; never before anything is picked', async () => {
    render(picker())
    expect(actions()).toBeNull()
    const m = manualSend()
    cleanup()
    render(picker({ send: m.send }))
    await pick(photos(2))
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Send 2 photos' })) })
    expect(actions().contains(screen.getByRole('button', { name: '0 of 2 sent' }))).toBe(true)
    expect(actions().contains(screen.getByText('Keep this open until it finishes.'))).toBe(true)
    await act(async () => { m.calls[0].ok(); m.calls[1].fail() })
    expect(actions().contains(screen.getByRole('alert'))).toBe(true)
    expect(actions().contains(screen.getByRole('button', { name: 'Try 1 again' }))).toBe(true)
  })

  it('k. the action row sticks to the foot of the scroll area, on the picker\'s own background, and covers the strip under it down to the safe area', () => {
    const r = rule('.ss-photos-actions')
    expect(r).toMatch(/position: sticky/)
    expect(r).toMatch(/bottom: 0/)
    expect(r).toMatch(/background: var\(--popover/)
    expect(r).toMatch(/z-index: \d/)
    // It reaches across the part's 16 px side padding, so nothing shows past its edges as the grid scrolls under it.
    expect(r).toMatch(/margin: 0 -16px/)
    expect(r).toMatch(/padding: [^;]*16px/)
    const under = rule('.ss-photos-actions::after')
    expect(under).toMatch(/top: 100%/)
    expect(under).toMatch(/env\(safe-area-inset-bottom/)
    expect(under).toMatch(/background: var\(--popover/)
  })

  it('l. Add more is a cell only where it shares a row: when the photos fill their rows it is a text button beside the count, still "Add more"', async () => {
    render(picker())
    await pick(photos(3))
    // 3 photos on a 4-column phone grid: Add more fills the fourth cell.
    expect(inGrid()).not.toBeNull()
    await pick([photo(4)])
    // 4 photos fill the row: Add more would sit alone in a row of its own, so it moves beside the count line.
    expect(inGrid()).toBeNull()
    const more = screen.getByRole('button', { name: 'Add more' })
    expect(actions().contains(more)).toBe(true)
    expect(more.dataset.form).toBe('inline')
    expect(line()).toHaveTextContent('4 photos')
    expect(more.closest('.ss-photos-status')?.contains(line())).toBe(true)
    expect(line().contains(more)).toBe(false)
    const click = vi.spyOn(input(), 'click')
    fireEvent.click(more)
    expect(click).toHaveBeenCalled()
    expect(rule('.ss-photos-more[data-form="inline"]')).toMatch(/min-height: 44px/)
    expect(rule('.ss-photos-more[data-form="inline"]')).toMatch(/aspect-ratio: auto/)
    // A remove brings the cell back; focus still lands on Add more after the last remove in a row.
    fireEvent.click(screen.getByRole('button', { name: 'Remove photo 4' }))
    expect(inGrid()).not.toBeNull()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Add more' }))
    // Eight fill two rows: inline again. At the limit there is no Add more at all.
    await pick(photos(4))
    expect(inGrid()).not.toBeNull()
    await pick([photo(9)])
    expect(inGrid()).toBeNull()
    expect(screen.getByRole('button', { name: 'Add more' }).dataset.form).toBe('inline')
  })

  it('l. in a desktop dialog the rows are 5 wide: 4 photos keep the cell, 5 move it beside the count', async () => {
    windowWidth(1440)
    render(<AppShell appName="Us" tiles={[]}>{picker()}</AppShell>)
    await pick(photos(4))
    expect(inGrid()).not.toBeNull()
    await pick([photo(5)])
    expect(inGrid()).toBeNull()
    expect(screen.getByRole('button', { name: 'Add more' }).dataset.form).toBe('inline')
  })

  it('m. a video tile with a poster frame carries a small play mark, so it reads as a video; with no frame the icon already says so', async () => {
    const poster = vi.fn(async (f: File) => (f.name === 'a.mov' ? { url: 'data:image/jpeg;base64,AAAA', seconds: 6 } : {}))
    render(picker({ accept: 'image/*,video/*', poster }))
    await pick([new File(['v'], 'a.mov', { type: 'video/quicktime' }), new File(['v'], 'b.mov', { type: 'video/quicktime' }), photo(3)])
    const framed = await screen.findByRole('img', { name: 'Video 1, 0:06' })
    const mark = framed.querySelector('.ss-photos-play') as HTMLElement
    expect(mark).not.toBeNull()
    expect(mark.getAttribute('aria-hidden')).toBe('true')
    expect(screen.getByRole('img', { name: 'Video 2' }).querySelector('.ss-photos-play')).toBeNull()
    expect(rule('.ss-photos-play')).toMatch(/var\(--popover/)
    expect(rule('.ss-photos-play')).toMatch(/pointer-events: none/)
  })
})

describe('Issue #1: the default poster lets go of its video before it frees the blob URL', () => {
  it('finish() removes the src, calls load(), and only then revokes the URL, so Chromium makes no request against a freed blob', async () => {
    const order: string[] = []
    vi.stubGlobal('URL', Object.assign(Object.create(URL), {
      createObjectURL: () => { order.push('create'); return 'blob:poster-1' },
      revokeObjectURL: (u: string) => { order.push(`revoke ${u}`) },
    }))
    const load = vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(function (this: HTMLMediaElement) {
      order.push(this.hasAttribute('src') ? 'load with src' : 'load')
    })
    vi.useFakeTimers()
    try {
      const got = videoPoster(new File(['v'], 'a.mov', { type: 'video/quicktime' }), { timeoutMs: 500 })
      await vi.advanceTimersByTimeAsync(600)
      expect(await got).toEqual({})
    } finally { vi.useRealTimers(); load.mockRestore() }
    expect(order).toEqual(['create', 'load', 'revoke blob:poster-1'])
  })
})
