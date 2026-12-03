// PIECE 5, SLOW AND OFFLINE (spec approved 2026-12-03). The loader that was showing stays; only its words change.
// useLoadWait decides the state: slow at 8 s with no answer, away when the request reached nothing, busy when the host
// said "not now", late when the app stopped waiting, offline at once when the device is. It tries again by itself on
// the `online` event and every 15 s while away; a busy host after 3 s, then every 15 s. A Try again tap starts the
// wait again from 0 s. WaitWords draws the words, the second line and Try again; SavedCopyNote is the note above a copy.
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { RETRY_MS, SLOW_MS, BUSY_RETRY_MS } from '../../src/loading/timing.js'
import { SavedCopyNote, WaitWords, useLoadWait, type LoadFailure } from '../../src/loading/wait.js'

let online = true
beforeEach(() => {
  online = true
  vi.spyOn(navigator, 'onLine', 'get').mockImplementation(() => online)
  vi.useFakeTimers()
})
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks() })
const goOffline = () => act(() => { online = false; window.dispatchEvent(new Event('offline')) })
const goOnline = () => act(() => { online = true; window.dispatchEvent(new Event('online')) })

describe('useLoadWait', () => {
  it('1-2. waiting for 8 s, then slow', () => {
    const { result } = renderHook(() => useLoadWait({ loading: true, onRetry: () => {} }))
    expect(result.current.wait).toBe('waiting')
    act(() => { vi.advanceTimersByTime(SLOW_MS - 1) })
    expect(result.current.wait).toBe('waiting')
    act(() => { vi.advanceTimersByTime(1) })
    expect(result.current.wait).toBe('slow')
  })

  it('a Try again tap starts the wait again from 0 s and asks again', () => {
    const onRetry = vi.fn()
    const { result } = renderHook(() => useLoadWait({ loading: true, onRetry }))
    act(() => { vi.advanceTimersByTime(SLOW_MS) })
    expect(result.current.wait).toBe('slow')
    act(() => { result.current.retry() })
    expect(onRetry).toHaveBeenCalledTimes(1)
    expect(result.current.wait).toBe('waiting')
    act(() => { vi.advanceTimersByTime(SLOW_MS - 1) })
    expect(result.current.wait).toBe('waiting')
  })

  it('3. away: nothing answered; it tries again every 15 s by itself', () => {
    const onRetry = vi.fn()
    const { result } = renderHook(() => useLoadWait({ loading: false, failure: 'away', onRetry }))
    expect(result.current.wait).toBe('away')
    act(() => { vi.advanceTimersByTime(RETRY_MS - 1) })
    expect(onRetry).not.toHaveBeenCalled()
    act(() => { vi.advanceTimersByTime(1) })
    expect(onRetry).toHaveBeenCalledTimes(1)
    act(() => { vi.advanceTimersByTime(RETRY_MS) })
    expect(onRetry).toHaveBeenCalledTimes(2)
  })

  it('4. busy: the host said "not now"; asked again after 3 s, then every 15 s', () => {
    const onRetry = vi.fn()
    const { result } = renderHook(() => useLoadWait({ loading: false, failure: 'busy', onRetry }))
    expect(result.current.wait).toBe('busy')
    act(() => { vi.advanceTimersByTime(BUSY_RETRY_MS) })
    expect(onRetry).toHaveBeenCalledTimes(1)
    act(() => { vi.advanceTimersByTime(RETRY_MS - 1) })
    expect(onRetry).toHaveBeenCalledTimes(1)
    act(() => { vi.advanceTimersByTime(1) })
    expect(onRetry).toHaveBeenCalledTimes(2)
  })

  it('5. offline at once, and tries again the moment the device is back online', () => {
    const onRetry = vi.fn()
    const { result } = renderHook(() => useLoadWait({ loading: true, onRetry }))
    goOffline()
    expect(result.current.wait).toBe('offline')
    // Offline wins over slow.
    act(() => { vi.advanceTimersByTime(SLOW_MS * 2) })
    expect(result.current.wait).toBe('offline')
    goOnline()
    expect(onRetry).toHaveBeenCalledTimes(1)
    expect(result.current.wait).toBe('waiting')
  })

  it('offline from the first frame when the device starts offline', () => {
    online = false
    const { result } = renderHook(() => useLoadWait({ loading: true, onRetry: () => {} }))
    expect(result.current.wait).toBe('offline')
  })

  it('6. late: the app stopped waiting; never away', () => {
    const { result } = renderHook(() => useLoadWait({ loading: false, failure: 'late', onRetry: () => {} }))
    expect(result.current.wait).toBe('late')
  })

  it('8. back: the answer arrives in any state and the wait is over', () => {
    let failure: LoadFailure | undefined = 'away'
    let loading = false
    const { result, rerender } = renderHook(() => useLoadWait({ loading, failure, onRetry: () => {} }))
    expect(result.current.wait).toBe('away')
    failure = undefined; loading = false
    rerender()
    expect(result.current.wait).toBe('waiting')
  })
})

describe.each(['theme-maison-dawn', 'theme-maison-night'])('%s: WaitWords', (theme) => {
  it('slow: the new words and Try again, in the loader\'s own status region', () => {
    const onRetry = vi.fn()
    render(<div className={theme}><WaitWords own="Opening the review from your Mac." wait="slow" host="your Mac" device="This phone" onRetry={onRetry} shown motion="moving" /></div>)
    const status = screen.getByRole('status')
    expect(status).toHaveTextContent('Still opening. Your Mac may be asleep.')
    expect(screen.queryByRole('alert')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(onRetry).toHaveBeenCalledTimes(1)
    // Try again does not take focus when it appears.
    expect(document.activeElement).toBe(document.body)
  })

  it('away: the second line says when it tries again by itself', () => {
    const { container } = render(<div className={theme}><WaitWords own="x" wait="away" host="your Mac" device="This phone" onRetry={() => {}} shown motion="moving" /></div>)
    expect(screen.getByRole('status')).toHaveTextContent('Your Mac is not answering. It may be asleep or offline.')
    expect(container.querySelector('.ss-load-second')).toHaveTextContent('This phone tries again every 15 seconds.')
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument()
  })

  it('busy and offline: no Try again', () => {
    const { rerender } = render(<div className={theme}><WaitWords own="x" wait="busy" device="This computer" onRetry={() => {}} shown motion="moving" /></div>)
    expect(screen.getByRole('status')).toHaveTextContent('The server is busy. This computer tries again in a moment.')
    expect(screen.queryByRole('button')).toBeNull()
    rerender(<div className={theme}><WaitWords own="x" wait="offline" device="This phone" onRetry={() => {}} shown motion="moving" /></div>)
    expect(screen.getByRole('status')).toHaveTextContent('This phone is offline. The page opens when the connection comes back.')
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('waiting: the loader\'s own words, with the shine; changed words have none', () => {
    const { rerender } = render(<div className={theme}><WaitWords own="Opening the review." wait="waiting" device="This phone" shown motion="moving" /></div>)
    expect(screen.getByRole('status')).toHaveTextContent('Opening the review.')
    expect(screen.getByRole('status').hasAttribute('data-shine')).toBe(true)
    rerender(<div className={theme}><WaitWords own="Opening the review." wait="slow" device="This phone" shown motion="moving" /></div>)
    expect(screen.getByRole('status').hasAttribute('data-shine')).toBe(false)
  })

  it('7. saved copy: a note, with Try again at its right', () => {
    const onRetry = vi.fn()
    render(<div className={theme}><SavedCopyNote time="9:41" host="your Mac" device="This phone" onRetry={onRetry} /></div>)
    const note = screen.getByRole('note')
    expect(note).toHaveTextContent('Showing what this phone saved at 9:41. Your Mac is not answering.')
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })
})
