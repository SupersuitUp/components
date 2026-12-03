// THE WORDS EVERY LOADING PIECE SAYS (spec approved 2026-12-03). Simplified Technical English: one idea in each
// sentence, active voice, "did not", no ellipsis, no exclamation marks. One module, so the page loader, the skeleton
// rows and a line all say "slow", "away", "busy" and "offline" the same way.
//
// The host word is the app's ("your Mac", "your PC", "your computer"). An app with no host of its own (every template
// today) passes none and gets the server forms. The device word is "This phone" on a touch screen and "This computer"
// on a desktop browser.

/** What a wait has become. `waiting`: the loader's own words. The rest: piece 5, slow and offline. */
export type WaitState = 'waiting' | 'slow' | 'away' | 'busy' | 'offline' | 'late'
export const WAIT_STATES: readonly WaitState[] = ['waiting', 'slow', 'away', 'busy', 'offline', 'late']

export type DeviceWord = 'This phone' | 'This computer'

export interface LoadingWords {
  retry: string
  /** The app's own words for a wait it gave up on while the host did answer, slowly. Never "away". */
  late: string
}
export const defaultLoadingWords: LoadingWords = {
  retry: 'Try again',
  late: 'That needs more than a quick answer.',
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const low = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)

/** "This phone" on a touch screen, else "This computer". */
export function deviceWord(): DeviceWord {
  try { return globalThis.matchMedia?.('(pointer: coarse)').matches ? 'This phone' : 'This computer' } catch { return 'This computer' }
}

/** A page loader's words: "Opening the review from your Mac." with a host, "Opening the review." without. */
export const openingWords = (thing: string, host?: string) => (host ? `Opening the ${thing} from ${host}.` : `Opening the ${thing}.`)
/** A section's line: "Reading what this world runs." */
export const readingWords = (what: string) => `Reading ${what}.`

export interface WaitWordsOptions {
  host?: string
  device: DeviceWord
  /** The app's words for `late`. */
  late?: string
}
export interface WaitWords {
  /** The words that replace the loader's own. Undefined while `waiting`. */
  words?: string
  /** When it tries again by itself (away). */
  second?: string
  /** Whether Try again shows. Not while offline (nothing can work) or busy (it asks again in a moment). */
  retry: boolean
  /** Whether the drawing stops: away and offline. */
  still: boolean
}

export function waitWords(state: WaitState, o: WaitWordsOptions): WaitWords {
  const host = o.host ? cap(o.host) : undefined
  switch (state) {
    case 'slow': return { words: host ? `Still opening. ${host} may be asleep.` : 'Still opening. The connection may be slow.', retry: true, still: false }
    case 'away': return {
      words: host ? `${host} is not answering. It may be asleep or offline.` : 'This did not load. The server is not answering.',
      second: `${o.device} tries again every 15 seconds.`, retry: true, still: true,
    }
    case 'busy': return { words: `${host ?? 'The server'} is busy. ${o.device} tries again in a moment.`, retry: false, still: false }
    case 'offline': return { words: `${o.device} is offline. The page opens when the connection comes back.`, retry: false, still: true }
    case 'late': return { words: o.late ?? defaultLoadingWords.late, retry: true, still: false }
    default: return { words: undefined, retry: false, still: false }
  }
}

/** The saved copy note: "Showing what this phone saved at 9:41. Your Mac is not answering." */
export function savedCopyWords(o: { host?: string; device: DeviceWord; time: string }): string {
  const first = `Showing what ${low(o.device)} saved at ${o.time}.`
  return o.host ? `${first} ${cap(o.host)} is not answering.` : first
}

/** Elapsed time for the working indicator: "just started", "4 min", "1 h", "1 h 12 min". Whole minutes. */
export function elapsed(ms: number): string {
  const min = Math.floor(ms / 60000)
  if (min < 1) return 'just started'
  if (min < 60) return `${min} min`
  const h = Math.floor(min / 60)
  const m = min % 60
  return m ? `${h} h ${m} min` : `${h} h`
}

/** Step progress words (piece 4). `count` is the bold part; `rest` follows it in the same line. */
export function stepWords(o: { done: number; total?: number; failed?: number; ended?: boolean }): { count: string; rest?: string; retry?: string; state: 'running' | 'done' | 'failed' } {
  const failed = o.failed ?? 0
  if (o.total === undefined) {
    if (o.ended && failed) return { count: `${o.done} done.`, rest: `${failed} did not finish.`, retry: `Try the ${failed} again`, state: 'failed' }
    if (o.ended) return { count: `${o.done} done.`, state: 'done' }
    return { count: o.done ? `Working. ${o.done} done so far.` : 'Working', state: 'running' }
  }
  if (o.ended && failed) return { count: `${o.done} of ${o.total} done.`, rest: `${failed} did not finish.`, retry: `Try the ${failed} again`, state: 'failed' }
  if (o.ended) return { count: `${o.total} of ${o.total}. Done.`, state: 'done' }
  return { count: `${o.done} of ${o.total}`, state: 'running' }
}
