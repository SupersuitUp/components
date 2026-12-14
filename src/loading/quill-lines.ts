export interface QuillText {
  kind: 'helpful' | 'charming'
  text: string
}

export const QUILL_LINES: readonly QuillText[] = [
  { kind: 'helpful', text: 'Reading your choices' },
  { kind: 'helpful', text: 'Asking {host}' },
  { kind: 'helpful', text: 'Checking for changes' },
  { kind: 'helpful', text: 'Opening the review' },
  { kind: 'helpful', text: 'Gathering your notes' },
  { kind: 'helpful', text: 'Finding where you left off' },
  { kind: 'helpful', text: 'Reading the latest reply' },
  { kind: 'helpful', text: 'Getting updates from {host}' },
  { kind: 'helpful', text: 'Checking what is ready' },
  { kind: 'helpful', text: 'Putting the page together' },
  { kind: 'helpful', text: 'Looking for new requests' },
  { kind: 'helpful', text: 'Waiting for {host}' },
  { kind: 'helpful', text: 'Reading the details' },
  { kind: 'helpful', text: 'Collecting the latest edits' },
  { kind: 'helpful', text: 'Checking what still needs you' },
  { kind: 'helpful', text: 'Getting the next page ready' },
  { kind: 'helpful', text: 'Finding the latest version' },
  { kind: 'helpful', text: 'Opening your workspace' },
  { kind: 'charming', text: 'Sharpening the nib' },
  { kind: 'charming', text: 'Chasing a runaway comma' },
  { kind: 'charming', text: 'Dotting the lowercase j' },
  { kind: 'charming', text: 'Untangling a footnote' },
  { kind: 'charming', text: 'Persuading the ink to dry' },
  { kind: 'charming', text: 'Practicing my signature' },
]

/** Indexable so a screenshot can go straight to any turn. The seed picks the
 * start in each list. A helpful fallback keeps even a charm-only list spaced. */
export function quillLine(turn: number, seed = 0, host = 'the server', lines = QUILL_LINES): QuillText {
  const helpful = lines.filter(l => l.kind === 'helpful')
  const charming = lines.filter(l => l.kind === 'charming')
  const pool = charming.length && turn % 4 === 3 ? charming : helpful
  const index = pool === charming ? Math.floor(turn / 4) : turn - (charming.length ? Math.floor(turn / 4) : 0)
  const line = pool.length ? pool[((seed >>> 0) + index) % pool.length] : QUILL_LINES[0]
  return { ...line, text: line.text.replaceAll('{host}', () => host) }
}

// A separate cycle keeps computer-specific claims out of ordinary page waits.
export const QUILL_READING_LINES: readonly QuillText[] = [
  { kind: 'helpful', text: 'Reading {host}' },
  { kind: 'helpful', text: 'Reading your recent files' },
  { kind: 'helpful', text: "Skimming today's notes" },
  { kind: 'helpful', text: 'Finding what changed on {host}' },
  { kind: 'helpful', text: 'Looking through your folders' },
  { kind: 'helpful', text: 'Checking your latest edits' },
  { kind: 'charming', text: 'Turning the pages of your week' },
  { kind: 'charming', text: 'Reading the fine print' },
]
