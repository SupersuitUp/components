import { act, fireEvent, render, screen } from '@testing-library/react'
import { SavedTake, takeFileName } from './saved-take.js'
import { defaultWords } from './words.js'

// A kept take can be saved to the device, so a recording a send keeps refusing (a server limit, a bug) is never lost.
describe('saving a kept recording to the device', () => {
  afterEach(() => vi.restoreAllMocks())

  it('names the file by when it was saved and the type it plays as', () => {
    const at = new Date(2031, 3, 5, 9, 7)
    expect(takeFileName('audio/mp4', at)).toBe('recording-2031-04-05-0907.m4a')
    expect(takeFileName('audio/webm;codecs=opus', at)).toBe('recording-2031-04-05-0907.webm')
    expect(takeFileName('', at)).toBe('recording-2031-04-05-0907.m4a')
  })

  it('Save downloads the take\'s own bytes as a file', async () => {
    const blob = new Blob(['take'], { type: 'audio/mp4' })
    const made: Blob[] = []
    Object.assign(URL, { createObjectURL: (b: Blob) => { made.push(b); return 'blob:take' }, revokeObjectURL: () => {} })
    const clicked: HTMLAnchorElement[] = []
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) { clicked.push(this) })
    render(<SavedTake blob={blob} ms={420_000} words={defaultWords} onRemove={() => {}} />)
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Save recording to this device' })) })
    expect(made).toEqual([blob])
    expect(clicked).toHaveLength(1)
    expect(clicked[0].getAttribute('href')).toBe('blob:take')
    expect(clicked[0].download).toMatch(/^recording-\d{4}-\d\d-\d\d-\d{4}\.m4a$/)
  })

  it('has nothing to save until the bytes are loaded', () => {
    render(<SavedTake blob={undefined} ms={1000} words={defaultWords} onRemove={() => {}} />)
    expect(screen.getByRole('button', { name: 'Save recording to this device' })).toBeDisabled()
  })
})
