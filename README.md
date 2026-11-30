# @supersuit/components

The Supersuit component library. Each component is one folder with its approved spec, its mockup, a React implementation and a conformance test.

## How the library works

- **One folder per component.** `specs/<name>/` holds the spec (`SPEC.md`: its states, sizes, behaviour, words and Maison tokens) and the approved mockup. `src/<name>/` holds the React implementation. `test/<name>/conformance.test.tsx` renders every state the spec names.
- **The spec is the component.** Any stack can build it: follow `SPEC.md` and the mockup. This repo holds the React implementation.
- **Import only what you use.** Each component is its own subpath, so an app that imports one component gets only that one. The root entry imports no component; it exports `components`, the list this version ships.

```tsx
import { VoiceField } from '@supersuit/components/voice-field'
import '@supersuit/components/voice-field/styles.css'
```

| Component | Import | Spec |
| --- | --- | --- |
| Voice field: one text box that can also be spoken | `@supersuit/components/voice-field` | [specs/voice-field](specs/voice-field/SPEC.md) |

`test/library.test.ts` refuses a component that is missing its spec, its mockup, its conformance test, its subpath export or its place in the `components` list.

## Voice field

One text box that can also be spoken. A React text field with a microphone inside it. It keeps every recording on the device until the recording is safely turned into words. It was extracted from the VoiceField and Recorder in Supertools, where it runs on every text box.

**The spec is [specs/voice-field/SPEC.md](specs/voice-field/SPEC.md)**, with [the approved mockup](specs/voice-field/approved-2026-11-30.png) ([its HTML source](specs/voice-field/approved-2026-11-30.html)). The mockup shows the five states in the light Dawn theme and the dark Maison night theme.

### 30 seconds

```bash
npm install @supersuit/components
```

```tsx
import '@supersuit/components/voice-field/styles.css'
import { useState } from 'react'
import { VoiceField, VoiceToasts, memoryStore } from '@supersuit/components/voice-field'

const store = memoryStore() // use an IndexedDB store in a real app (see "The store")

export function Note() {
  const [text, setText] = useState('')
  return (
    <div className="vf-theme-dawn">
      <VoiceField store={store} id="note" label="Why it matters" placeholder="Why it matters (optional)" multiline
        value={text} onChange={setText}
        transcribe={async (key, blob, ms) => {
          const r = await fetch('/api/transcribe', { method: 'POST', body: blob })
          if (r.status >= 500) throw new Error('away')        // thrown: the take is kept and sent again later
          if (!r.ok) return { refused: `status ${r.status}` }  // refused: the take is kept, and the person is told
          return { text: (await r.json()).text }
        }}
        onSend={() => { /* send text */ }} />
      <VoiceToasts />
    </div>
  )
}
```

### The five states

1. **Empty.** A quiet mic waits inside the box.
2. **Recording.** The mic turns red with a stop square. Its ring grows with your voice. The time shows in the box.
3. **Turning speech into words.** The box is read-only, says "Writing down what you said", and shows a thin progress line. Send waits.
4. **Words filled in.** The heard words are added after what was typed. Send sits inside the box, beside the mic.
5. **Saved, not sent yet.** A recording that could not be sent stays in the box with play, its waveform, its length and remove, over "Will send when you're back online".

`test/voice-field/conformance.test.tsx` renders each state in both themes.

### The rules it keeps

- **Tap to start, tap again to stop. Or hold, and let go to stop.** Tap or hold is decided by how long the take has run when the finger lifts, never by the time since the press. A phone opens its microphone slowly, so timing from the press read a tap as a short hold.
- **A cancelled touch never stops a take.** The take keeps going until the next tap.
- **The microphone is asked for inside the press**, before anything is awaited, so iPhone Safari counts the press as the gesture.
- **The mic is `aria-pressed` while it records.**
- **Nothing said is lost.** The default recorder writes every second of a take to the store as it is recorded. A take is deleted from the device only after the transcriber answered with its words. A take the transcriber refused, or could not be reached for, is kept and sent again on the next open, when the network comes back, and every 15 seconds.
- **No transcriber, no problem.** Leave out `transcribe` (a hosted page with no computer behind it) and every take is kept in the box with play and remove. Read the audio with `takeBlob(store, key)`.
- **Typed words are saved as they are typed** and put back on the next open, with "Restored your unsent note". The words a screen opens the field with are not a draft. A clear deletes the draft at once.

### Props

| Prop | What it does |
| --- | --- |
| `store` | Required. Where drafts and recordings are kept (see "The store"). |
| `id` | Required. Names this field's draft and kept recordings. Keep it stable across visits. |
| `label` | Required. The field's name, for a screen reader. The mic is "Say it: {label}". |
| `value`, `onChange` | The words, controlled. |
| `placeholder`, `multiline`, `rows`, `type`, `autoFocus` | As on any text field. `rows` opens a multiline box that many lines tall. |
| `transcribe(key, blob, ms)` | Turns a take into words. Return `{ text }`, return `{ refused }` to keep it and say why, or throw when the transcriber cannot be reached. Absent: every take is kept. |
| `onHeard({ text, ms })` | A take became words. |
| `onKept({ key, ms })` | The screen keeps takes itself. Without it, the field keeps them and shows them in the box. |
| `onHearing(bool)` | A take started or stopped being written down. |
| `onSend`, `sendDisabled`, `sendLabel` | Draws Send inside the box. |
| `persist` | Save typed words as they are typed. Default `true`. |
| `disabled` | Disables the mic. |
| `toast` | The app's own toast function, `({ id, text, tone, ms }) => void`. Default: the package's, shown by `<VoiceToasts />`. |
| `words` | Replace any sentence. See `VoiceFieldWords` in `src/voice-field/words.ts`. Each is a function read when it is said. |
| `reach` | `{ mark(up), check(force) }`: whether the transcriber can be reached. Default reads `navigator.onLine`. |
| `isUnreachable(e)` | Whether a thrown error means the transcriber is away (then `reach.mark(false)`). Default: every error. |
| `newKey()` | Makes the key a take is stored under. |
| `startTake` | The recording layer. Default: `@supersuit/suggest-a-change`'s, which writes each second to the store. |
| `status` | Show the time, the wait and the waiting note inside the box. Default `true`. |
| `savedTakes` | Show kept recordings in the box. Default `true`. |
| `Mic` | A component in place of the package's `Recorder`, for an app that wraps it with its own defaults. |
| `micKey` | Sets `data-key-hint` on the mic, for an app that draws a keyboard hint. |
| `leading` | Drawn inside the box before the words (a search magnifier). |
| `className`, `inputClassName`, `sendClassName`, `labelClassName` | Extra classes, for an app that draws the box with its own CSS. The label is always visually hidden. |

`Recorder` is the mic on its own, with the same rules. Its extra props: `size` (`inline`, `small`, `large`), `badge` (the time on the button), `onState`, `inlineWait` (`ring` or `trace`), `keyEvent` (the event `pressVoice(el, 'toggle' | 'cancel', event)` sends) and `classNames`.

### The store

The field never opens a database itself. It takes a store with two shelves, `kv` for small records and `blobs` for audio:

```ts
interface VoiceStore {
  get<T>(shelf: 'kv' | 'blobs', key: string): Promise<T | undefined>
  put(shelf: 'kv' | 'blobs', key: string, value: unknown): Promise<void>
  del(shelf: 'kv' | 'blobs', key: string): Promise<void>
}
```

`openStore()` from `@supersuit/suggest-a-change/client` is an IndexedDB store with this shape. `memoryStore()` keeps nothing past a reload, so use it only in tests.

### Themes

Two themes ship in `styles.css`. Put the class, or `data-vf-theme`, on the field or on any element above it.

| Theme | Where | Ground | To press | Focus |
| --- | --- | --- | --- | --- |
| `vf-theme-dawn` (default) | Member screens | Dawn `#F3E5D5`, card `#FAF7F2` | Navy `#22324A` | Slate `#2B3B50` |
| `vf-theme-night` | Artifacts pages | Night `#17171A` | Bronze `#A8834F` | Bronze |

The recording red (`#DE6152`) and the answering teal (`#58E1D1`) are the same in both.

To restyle, set the variables: `--vf-ground`, `--vf-card`, `--vf-field`, `--vf-text`, `--vf-mute`, `--vf-placeholder`, `--vf-line`, `--vf-border`, `--vf-accent`, `--vf-filled`, `--vf-on-filled`, `--vf-rec`, `--vf-rec-text`, `--vf-on`, `--vf-on-live`, `--vf-toast-bg`, `--vf-toast-text`, `--vf-radius`, `--vf-font`, and the trace colours `--vf-trace-tail`, `--vf-trace-head`, `--vf-trace-rec-tail`, `--vf-trace-rec-head`.

An app with its own CSS can skip `styles.css` and pass classes instead (`className`, `classNames`). Supertools does this.

## Develop

```bash
npm install
npm test                  # vitest and testing-library: every component, plus the library's shape
npm run build             # dist/, checked by scripts/check-dist.mjs
npm run check:consumer    # packs the tarball, installs it under .tmp/, imports each subpath
bash scripts/mutate.sh    # breaks each voice-field rule on purpose; every line must say "caught"
npx vite demo/voice-field # the five states, live, in both themes
```

## Contributing

### Adding a component

1. **Spec first.** Write `specs/<name>/SPEC.md`: its states, sizes, behaviour, words and Maison tokens.
2. **Mockup next.** Put the mockup beside the spec, as an image and its HTML source, every state in both themes.
3. **Get Gary's approval.** Write the approval date into the spec and the mockup's file name. No code before this.
4. **Then the code.** Build `src/<name>/` with an `index.ts`, and a `styles.css` if it has styles.
5. **Write the conformance test.** `test/<name>/conformance.test.tsx` renders every state the spec names.
6. **Wire it in.** Add `<name>` to `components` in `src/index.ts`, and add `./<name>` (and `./<name>/styles.css`) to `exports` in `package.json`.
7. **Run `npm run check`.** `test/library.test.ts` fails until steps 1, 2, 5 and 6 are done.

A change to an approved component changes its spec and mockup first, with Gary's approval, then the code.

### Releasing

Bump the version in `package.json`, add the CHANGELOG entry, commit, then push a tag: `git tag vX.Y.Z && git push origin vX.Y.Z`. GitHub Actions publishes through npm trusted publishing (OIDC). No token is stored anywhere. See `.github/workflows/publish.yml`.

## License

MIT
