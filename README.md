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
| Row: one line in a list, and the fold that groups rows | `@supersuit/components/row` | [specs/row](specs/row/SPEC.md) |
| Choice chips: pick one or pick several, as pills | `@supersuit/components/choice-chips` | [specs/choice-chips](specs/choice-chips/SPEC.md) |
| Page header: Back, the screen's name and More | `@supersuit/components/page-header` | [specs/page-header](specs/page-header/SPEC.md) |
| App shell: a phone column, or a side menu and a wide main area from 1024 px | `@supersuit/components/app-shell` | [specs/app-shell](specs/app-shell/SPEC.md) |
| Tile grid: the home screen, from the app shell's tile list | `@supersuit/components/tile-grid` | [specs/tile-grid](specs/tile-grid/SPEC.md) |
| Photo picker: pick several photos, one caption, send | `@supersuit/components/photo-picker` | [specs/photo-picker](specs/photo-picker/SPEC.md) |
| Empty state and status line: "Nothing yet", and what happened after a button | `@supersuit/components/empty-state` | [specs/empty-state](specs/empty-state/SPEC.md) |
| Bell: the unread count at the top right of every screen | `@supersuit/components/bell` | [specs/bell](specs/bell/SPEC.md) |
| Notice list: the Notifications page, Today and Earlier | `@supersuit/components/notice-list` | [specs/notice-list](specs/notice-list/SPEC.md) |
| Notice settings: this phone, what buzzes, quiet hours | `@supersuit/components/notice-settings` | [specs/notice-settings](specs/notice-settings/SPEC.md) |
| Push opt-in: the card that helps a person turn buzzes on | `@supersuit/components/push-opt-in` | [specs/push-opt-in](specs/push-opt-in/SPEC.md) |
| Button: one raised key that sinks when pressed, and the button row | `@supersuit/components/button` | [specs/button](specs/button/SPEC.md) (proposed) |
| Backdrop: soft light behind a whole app, drifting slowly | `@supersuit/components/backdrop` | [specs/backdrop](specs/backdrop/SPEC.md) (proposed) |
| Card: one thing that stands apart and waits for an answer | `@supersuit/components/card` | [specs/card](specs/card/SPEC.md) (proposed) |
| Disclosure: a heading that opens what is under it | `@supersuit/components/disclosure` | [specs/disclosure](specs/disclosure/SPEC.md) (proposed) |
| Face: a person in a colour that is theirs, a few faces, and the people at the top of a home | `@supersuit/components/face` | [specs/face](specs/face/SPEC.md) (proposed) |
| Home header: the app's name, a line, and the round buttons | `@supersuit/components/home-header` | [specs/home-header](specs/home-header/SPEC.md) (proposed) |
| Prints: new moments as a stack of photo prints | `@supersuit/components/prints` | [specs/prints](specs/prints/SPEC.md) (proposed) |
| Reactions: what people gave a thing, and one small way to give one | `@supersuit/components/reactions` | [specs/reactions](specs/reactions/SPEC.md) (proposed) |
| Switch row: one setting, on or off | `@supersuit/components/switch-row` | [specs/switch-row](specs/switch-row/SPEC.md) (proposed) |
| Appearance: System, Light or Dark | `@supersuit/components/appearance` | [specs/appearance](specs/appearance/SPEC.md) (proposed) |

`test/library.test.ts` refuses a component that is missing its spec, its mockup, its conformance test, its subpath export or its place in the `components` list.

### The stylesheets sit in a cascade layer, so your classes win

Every built `styles.css` puts its rules in the cascade layer `components` (since 0.5.0). So a class you pass in `className`, such as a Tailwind margin, beats the library's own rule for that element, and you no longer need a wrapper to space a library part.

- **Tailwind v4** declares `@layer theme, base, components, utilities`, and each library file opens with the same statement. So the order holds whichever stylesheet the page loads first: utilities beat the library, and the library beats Tailwind's preflight (its button reset in `base`). Nothing to set up.
- **Your own CSS with no layers** (any app without Tailwind) beats the library too, because unlayered CSS beats every layer. The library still beats the browser's defaults. So a global reset you write unlayered, such as `button { background: none }`, now wins over the library's buttons: put resets in `@layer base` to keep them under the library.
- **Your own layers:** name `components` in your order statement where you want the library, for example `@layer reset, base, components, app, utilities;`.

`npm run build` writes the layer (`scripts/copy-css.mjs`); `test/styles-layer.test.ts` and `scripts/check-dist.mjs` refuse a built stylesheet with a rule outside it.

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
| `member` | Who is signed in. Their draft and kept recordings are theirs alone: another member opening the same field on the same device sees an empty box. What was kept with no member named is dropped. Call `forgetMemberDrafts(store, member)` at sign-out. An app with members always passes it. |
| `label` | Required. The field's name, for a screen reader. The mic is "Say it: {label}". |
| `value`, `onChange` | The words, controlled. |
| `placeholder`, `multiline`, `rows`, `type`, `autoFocus` | As on any text field. `rows` opens a multiline box that many lines tall. |
| `transcribe(key, blob, ms)` | Turns a take into words. Return `{ text }`, return `{ refused }` to keep it and say why, or throw when the transcriber cannot be reached. Absent: every take is kept. |
| `onHeard({ text, ms })` | A take became words. |
| `onKept({ key, ms })` | The screen keeps takes itself. Without it, the field keeps them and shows them in the box. |
| `onHearing(bool)` | A take started or stopped being written down. |
| `onSend`, `sendDisabled`, `sendLabel` | Draws Send inside the box. |
| `keepAudio` | Keep each recording with the words. `onSend({ text, audio })` gets the words and every take in the box (`{ key, blob, type, ms }`); the takes leave the device once its promise resolves, and stay if it throws. Default `false`. |
| `attachRecording` | `'ask'`: keep each take as `keepAudio` does, and draw a "Send the recording too" check under the words while a take is in the box (spec states 6 to 8). Ticked, Send gets the words and the takes; unticked, the takes stay in the box at 0.45 opacity and Send gets `{ text, audio: [] }`, after which the takes leave the device. Default off. |
| `attachDefault` | Whether that check starts ticked. Default `true`. |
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

Hands-free takes: a screen that records one take after another with no press for each (a live witnessing session) opens the microphone once, inside the press, with `openMic()`, and records each take with `heldMicTake(stream, { onChunk })`, a `startTake` that never closes the microphone. Call `take.stop()` to cut one and start the next; close the stream when the screen is done.

### The store

The field never opens a database itself. It takes a store with two shelves, `kv` for small records and `blobs` for audio:

```ts
interface VoiceStore {
  get<T>(shelf: 'kv' | 'blobs', key: string): Promise<T | undefined>
  put(shelf: 'kv' | 'blobs', key: string, value: unknown): Promise<void>
  del(shelf: 'kv' | 'blobs', key: string): Promise<void>
}
```

`deviceVoiceStore(name?)` is this store in the browser's database, ready at once (it opens in the background, and falls back to memory where there is no database). `openStore()` from `@supersuit/suggest-a-change/client` is the IndexedDB store underneath. `memoryStore()` keeps nothing past a reload, so use it only in tests.

### Themes

Two themes ship in `styles.css`. Put the class, or `data-vf-theme`, on the field or on any element above it.

| Theme | Where | Ground | To press | Focus |
| --- | --- | --- | --- | --- |
| `vf-theme-dawn` (default) | Member screens | Dawn `#F3E5D5`, card `#FAF7F2` | Navy `#22324A` | Slate `#2B3B50` |
| `vf-theme-night` | Artifacts pages | Night `#17171A` | Bronze `#A8834F` | Bronze |

The recording red (`#DE6152`) and the answering teal (`#58E1D1`) are the same in both.

To restyle, set the variables: `--vf-ground`, `--vf-card`, `--vf-field`, `--vf-text`, `--vf-mute`, `--vf-placeholder`, `--vf-line`, `--vf-border`, `--vf-accent`, `--vf-filled`, `--vf-on-filled`, `--vf-rec`, `--vf-rec-text`, `--vf-on`, `--vf-on-live`, `--vf-toast-bg`, `--vf-toast-text`, `--vf-radius`, `--vf-font`, and the trace colours `--vf-trace-tail`, `--vf-trace-head`, `--vf-trace-rec-tail`, `--vf-trace-rec-head`.

An app with its own CSS can skip `styles.css` and pass classes instead (`className`, `classNames`). Supertools does this.

## Row

One line in a list: an optional picture, a title, a quieter second line, and one end item (a count, a chevron or a time). A `Fold` groups rows, says how many it holds, and opens or closes. The spec is [specs/row/SPEC.md](specs/row/SPEC.md).

```tsx
import { Row, RowList, Fold } from '@supersuit/components/row'
import '@supersuit/components/row/styles.css'

<RowList>
  <Row href="/meetings/1" title="Weekly sync" second="Ada and Bo, 45 minutes" lead={{ initials: 'AB' }} end={{ time: 'Tue' }} unread />
</RowList>
<Fold label="Done" count={2} open={open} onToggle={setOpen}>
  <Row href="/x" title="Rent" end={{ chevron: true }} />
</Fold>
```

- The whole row is one target: a link with `href` (`linkAs` takes Next.js `Link`), else a button. `action` draws an optional button beside it, never inside it.
- `titleContent` draws the title with markup (bold names) while `title` stays its plain name; `note` is a small third line; an avatar or photo lead takes a `badge`, a small icon in a 20 px circle at its corner (0.7.9).
- `selected` sets `aria-current="page"`; use it only in a desktop list beside its detail. `unread` adds the dot and "Unread" before the name. A count is read as "{n} waiting".
- A title takes two lines on a phone and one from 1024 px or in a `look="pane"` list (`titleLines` overrides). The colours are the theme roles a compiled brand theme sets (`.theme-maison-dawn`, `.theme-maison-night`); with no theme, Maison Dawn.
- `test/row/conformance.test.tsx` renders every state in both themes.

## Choice chips

Pick one or pick several, as pills, every chip at least 44 px tall. The spec is [specs/choice-chips/SPEC.md](specs/choice-chips/SPEC.md).

```tsx
import { ChoiceChips } from '@supersuit/components/choice-chips'
import '@supersuit/components/choice-chips/styles.css'

<ChoiceChips mode="several" label="Category" optional options={[{ value: 'meals', label: 'Meals' }]} value={tags} onChange={setTags} />
<ChoiceChips mode="one" label="Paid with" required options={[{ value: 'me', label: 'I paid' }, { value: 'company', label: 'The company paid' }]} value={paid} onChange={setPaid} />
```

- **Pick several** is a `role="group"` of `aria-pressed` buttons. A chosen chip is filled and carries a tick. A disabled option stays focusable, is `aria-disabled`, and is described by the help line.
- **Pick one** is a `role="radiogroup"`: one option in the tab order, arrow keys move the choice and skip disabled options. A second tap clears an `optional` question, never a `required` one.
- A track that does not fit its container draws as wrapping chips with the same radio semantics. The switch is measured with a `ResizeObserver`; `layout="track"` or `"wrap"` forces one form.
- `onChange` runs on every tap. There is no Apply button.

## Page header

The top of every screen below the home: Back, the screen's name, and the three-dots More menu with Suggest a change. The spec is [specs/page-header/SPEC.md](specs/page-header/SPEC.md).

```tsx
import * as homeScreen from '@supersuit/home-screen-app'   // backReveal and backRevealAt
import { PageHeader } from '@supersuit/components/page-header'
import '@supersuit/components/page-header/styles.css'

<PageHeader title="Lunch with Ada" back={{ href: '/expenses', label: 'Expenses' }} backReveal={homeScreen}
  actions={[{ label: 'Edit', icon: <Pencil /> }]} onSuggest={openSuggest} onMySuggestions={openMine} />
```

- **Back is a link to a fixed parent**, named "Back to {parent}", never `history.back()`.
- **On a phone** (and at every width outside the app shell): the 44 px back row, then the title under it. The floating Back is drawn only while `backReveal` says it is shown. It follows the page and any scroller at least 60% of the window tall.
- **On a desktop inside the app shell** (1024 px and up): a 72 px title row with no Back. Each action is a filled pill with its word. `pane="detail"` makes the item title an `h2`; `pane="list"` keeps the screen's `h1`. `deep` adds the "‹ Parent" crumb.
- **An action with `href` is a link** drawn with `linkAs` (Next.js `Link`); one without is a button. `external: true` opens it in a new tab as a plain `<a>`.
- **`quietTitle`** keeps the title as the screen's heading for a screen reader but does not draw it under the back row on a phone. The desktop title row keeps it.
- **`ruleWidth`** (a CSS length, e.g. `'608px'`) draws the line under the desktop title row at most that wide, centered, for a page whose body is a narrower centered column (a thread). Without it the line spans the row; a phone has no line (cofounders-template#28).
- **`bell`** takes the library's `Bell` and draws it first among the buttons, a round 44 px button on a phone and on a desktop (0.7.9).
- **More** is a menu button: the app's `menu` items, then Suggest a change and My suggestions. Arrow keys move, Enter picks, Escape closes and returns focus to More. `signedIn={false}` drops it.
- The shell's state (`ShellContext`, `useDesktop`, `DESKTOP_QUERY`) is exported here too. The app shell provides it.
- `@supersuit/home-screen-app` is not a dependency of this package, so the app passes its rule in. Without `backReveal`, nothing floats.

## App shell

The page frame every app sits in. Below 1024 px it is one phone column, at most 30rem, with safe-area padding. From 1024 px (measured on the window) it is a 240 px side menu and a wide main area. The spec is [specs/app-shell/SPEC.md](specs/app-shell/SPEC.md).

```tsx
import { AppShell, ShellSheet } from '@supersuit/components/app-shell'
import '@supersuit/components/app-shell/styles.css'

const tiles = [
  { id: 'waiting', name: 'Waiting on you', href: '/waiting', icon: <Inbox />, count: 3, waiting: true },
  { id: 'meetings', name: 'Meetings', href: '/meetings', icon: <Calendar />, count: 12 },
]

<AppShell appName="Cofounders" tiles={tiles} current="meetings" person={{ name: 'Ada Lovelace' }}
  layout="list-detail" thing="meeting" listLabel="Meetings" list={<RowList look="pane">...</RowList>}
  detailLabel={item?.title} detailHeader={item && <PageHeader pane="detail" title={item.title} back={{ href: '/meetings' }} />}
  detail={item && <Meeting item={item} />} />
```

- **The shell draws the side menu from `tiles`**, the same list the launcher reads: icon, name, count. A filled count waits on this person (`waiting`); an outlined one is a plain total. `off` tiles are left out. `folder: 'more'` tiles show under the separator only while something in them waits or is new. `extra` holds app-wide entries such as Search. A tile's `menuIcon`, when given, is the side menu's icon in place of `icon`, for a grid picture that would not read at 20 px.
- **A screen declares its layout:** `single` (one page, at most 52rem) or `list-detail` (a 360 px list and a detail pane whose text is at most 44rem). On a phone, the open item shows alone. When another item opens, focus goes to the detail pane's heading.
- **`ShellSheet`** is a sheet on a phone and a centred 560 px dialog from 1024 px, with the same content. Escape, the scrim and Close close it. It traps focus and gives it back.
- `HomeColumns` sets the home's sections side by side on a desktop. `grow` lets a screen widen to 44rem from 768 px inside the phone column.
- "Skip to content" is the first focusable item. The layout is plain CSS media queries, so it works in Next.js and Vite apps alike; the same 1024 px query, read in script, tells the page header and the sheet which form to take.

## Tile grid

The home screen of an app on a phone: a grid of tiles, each an icon (or a picture), a name and at most one count. The spec is [specs/tile-grid/SPEC.md](specs/tile-grid/SPEC.md).

```tsx
import { TileGrid } from '@supersuit/components/tile-grid'
import '@supersuit/components/tile-grid/styles.css'
import '@supersuit/components/empty-state/styles.css'   // no tiles
import '@supersuit/components/app-shell/styles.css'     // the More folder's sheet

<TileGrid appName="Cofounders" tiles={tiles} size="regular" onHold={(tile) => openMoveSheet(tile)} />
```

- **It reads the app shell's `tiles`, with the shell's own count rules** (`src/app-shell/tiles.ts`, shared by both): filled when `waiting`, outlined for a total, "99+" over 99 (the screen reader hears the real number), a dot for `new` with no number. Read "Expenses, 2 waiting", "Agenda, 4", "Photos, new".
- `size="large"` is 2 columns with bigger icons and names. A tile may give a `picture` that fills its square.
- `folder: 'more'` tiles sit in the More folder ("More, {n} tiles"), which opens the shell's sheet; a tile that waits or is new (the dot) moves out onto the home.
- `loading` shows six skeleton tiles. With no tiles it shows the empty state. Inside the app shell from 1024 px it is not drawn: the side menu holds the same tiles.
- A press held 500 ms, or a right-click, calls `onHold(tile)`; the app draws its own sheet. A drift past 10 px cancels it.

## Photo picker

Pick several photos, see them as a grid, add one caption, and send. The app owns uploading. The spec is [specs/photo-picker/SPEC.md](specs/photo-picker/SPEC.md).

```tsx
import { PhotoPicker } from '@supersuit/components/photo-picker'
import '@supersuit/components/photo-picker/styles.css'
import '@supersuit/components/voice-field/styles.css'

<ShellSheet open={open} title="Add photos" onClose={() => { if (!busy) setOpen(false) }}>
  <PhotoPicker voice={{ store, id: 'album-caption', transcribe }} max={10} onBusyChange={setBusy}
    send={async ({ file, key, caption }, progress) => upload(file, { key, caption, onProgress: progress })}
    onDone={() => setOpen(false)} onCancel={() => setOpen(false)} />
</ShellSheet>
```

- **`send(photo, progress)`** is called for three photos at once. It reports progress from 0 to 1 and throws when a photo did not send. "Try {n} again" sends only the failed photos, each with the same `key` on every try.
- **`max`** is 10 by default. Picks past it are left out, and the line says how many. `max={1}` shows one larger preview and Retake.
- The caption is one voice field for the batch. The app gives the verb (`verb="Share"`); the default is "Send {n} photos". `caption={false}` leaves the caption out (then `voice` is not needed).
- **When `send` throws an `Error` with a message**, the status line shows the message after the default words. Throw words written for the person, never a raw network error.
- **`accept`** is `image/*` by default. `accept="image/*,video/*"` takes videos too, and a video is sent as it is. A video with no type (an iPhone's `.MOV` often has none) is known by its extension (`isVideo`) and sent with the type the extension names. A video tile shows a poster frame and its length when the browser draws one within 1.5 s (`videoPoster`), and its icon and name until then, or when it cannot (iOS Safari often cannot). **`capture="environment"`** opens the camera first. **`fields`** holds the app's own fields for the batch, under the caption.
- **`sendBlocked`** holds Send (and Try again) off with the app's reason shown above the buttons: `sendBlocked={moment ? undefined : 'Pick a moment first.'}`. The button stays in the tab order and is read with the reason. **`onChange(files)`** hears the picked files, in grid order, on every add (after the limit's trim), remove and Retake, so the app's title and date suggestions stay right.
- The caption takes the brand theme's colours (dark in Maison Night) with no `vf-theme-*` class; with no brand theme it keeps the voice field's own theme.
- A photo is made ready before it sends (`readyPhoto`): a JPEG of 25 MB or less goes as it is; anything else is turned the right way up and redrawn as a JPEG, quality 0.92, at most 4096 px. A photo the browser cannot open is left out, and the line says so.
- **The status line, the reason Send is held and the buttons stick to the foot of the sheet's scroll area** (0.6.1), so an app's tall `fields` never push Send out of view on a phone. When the photos fill their rows, Add more is a text button beside the count line rather than a row of its own. A video tile with a poster frame carries a small play mark.
- From 1024 px the grid has 5 columns and photos can be dropped onto it. While it sends, Escape does nothing, leaving the page asks first, and `onBusyChange(true)` tells the app to keep the sheet open.
- Not in version 1: keeping picked photos on the phone until they are sent.

## Empty state and status line

One part, two pieces. The spec is [specs/empty-state/SPEC.md](specs/empty-state/SPEC.md).

```tsx
import { EmptyState, StatusLine } from '@supersuit/components/empty-state'
import '@supersuit/components/empty-state/styles.css'

<EmptyState size="compact" />                                          // "Nothing yet."
<EmptyState title="No meetings yet" line="A recording lands here once your machine archives it." icon={<Calendar />} />
<EmptyState kind="no-results" line="Try fewer words." />
<StatusLine state={state} text={state === 'failed' ? 'That did not send.' : undefined} offline={!navigator.onLine}
  onRetry={send} onHidden={() => setState('idle')} />
```

- **`EmptyState`**: `compact` (one left-aligned line), `full` (centred: an optional icon, a title that is a `<p>`, an optional line, one button at most) or `pane` (a desktop detail pane). No results never shows an icon.
- **`StatusLine`**: always in the page as a polite live region that keeps 44 px. `working` shows a spinner and one word; `done` a tick, gone after 4 seconds; `failed` the alert icon, the words in `destructive` with `role="alert"`, and a 44 px Try again button. No toasts.

## Quill loader (approved 2026-12-14)

Part of `@supersuit/components/loading`: the Pluma quill in a loop, with a rotating line under it, at page size or inline. **Lift is the default** (the owner's pick, 2026-12-14): a page rises out of the brand's lit laptop and turns to light in the feather, over reading lines such as "Reading your computer" and, one time in four, a charming one ("Turning the pages of your week"). Five more motions stay as named options: `write`, `fill`, `float`, `skim` and `leaf`. The lines live in one file, `src/loading/quill-lines.ts`; pass `host="your Mac"`, your own `lines`, or one fixed `words`. `node scripts/build-quill-preview.mjs <out.html>` writes a self-contained preview from the same CSS, mark and lines. Spec: [specs/loading/SPEC.md](specs/loading/SPEC.md), section 7.

```tsx
import { QuillLoader, QuillLine } from '@supersuit/components/loading'
import '@supersuit/components/loading/styles.css'
import '@supersuit/components/loading/quill-loader.css'

<QuillLoader host="your Mac" />
<QuillLine words="Reading the choice" />
```

## The shared notification bell: bell, notice list, notice settings, push opt-in

Four parts for one Notifications experience in every app. They take plain props and import no notification package: the app counts, groups, writes each sentence and keeps each choice; the parts draw. The specs are [bell](specs/bell/SPEC.md), [notice list](specs/notice-list/SPEC.md), [notice settings](specs/notice-settings/SPEC.md) and [push opt-in](specs/push-opt-in/SPEC.md).

```tsx
import { Bell } from '@supersuit/components/bell'
import { NoticeList } from '@supersuit/components/notice-list'
import { NoticeSettings } from '@supersuit/components/notice-settings'
import { PushOptIn } from '@supersuit/components/push-opt-in'
// styles: bell, notice-list (with row and empty-state), notice-settings and push-opt-in (with app-shell, for the sheet)

<PageHeader title="Co-witness" back={{ href: '/', label: 'Day Ones' }} bell={<Bell count={unreadThreads} href="/notifications" linkAs={Link} />} />

<AppShell layout="list-detail" listHeader={<PageHeader title="Notifications" pane="list" />} list={<>
  <PushOptIn state={push} appName="Day Ones" onTurnOn={ask} onNotNow={later} />
  <NoticeList groups={{ today, earlier }} onOpen={(row) => go(`/n/${row.id}`)} onMarkAll={markAll} hasOlder={more} onShowOlder={older} />
</>} detail={openItem} ... />

<NoticeSettings appName="Day Ones" phone={{ state: push, onTurnOn: ask, onTest: test }}
  kinds={kinds} onKind={(id, value) => save(id, value)} quiet={{ on, from: '22:00', to: '07:00', onToggle, onChange }} />
```

- **`Bell`** is a 44 px round button with the count of unread threads, drawn with the app shell's count rule (99+), hidden at 0, named "Notifications, {n} unread". The count is the theme's accent (`accent-ink`), never red. Put it in `PageHeader`'s `bell` slot: it comes first among the buttons, and stays round on a desktop.
- **`NoticeList`** draws each thread on the library's `Row`: the avatar with the tile's icon on it, the sentence with bold names (`sentence`, a node; the plain text is read), the detail, a "For you" line, the time, and the unread dot. Today and Earlier, Mark all read in the first heading while a row is unread, Show older while `hasOlder`. It never marks a row read. Inside the app shell on a desktop it takes the row's `pane` look, so put it in `layout="list-detail"` with the open item beside it.
- **`NoticeSettings`** draws This phone (the same states as the opt-in, plus `refused` with a reason), What buzzes your phone (Buzz, Bell only, Off as a radiogroup per kind), and Quiet hours (a switch, and From and To as "HH:MM").
- **`PushOptIn`** draws the install card (its steps open in `ShellSheet`), the ask card (Turn on, Not now) or the denied card, and nothing for `on` or `later`. The phone's prompt comes only from Turn on.

## Brand themes: `@supersuit/components/theme` and `supersuit-theme`

A brand theme is one JSON record in the `brand-theme/v1` format: colours, type, corner, depth, sounds and the depth bar. The spec is [specs/brand-theme/v1/SPEC.md](specs/brand-theme/v1/SPEC.md). It ships in the package at the same path, and it has no public URL yet. Maison's records are `themes/maison-dawn.theme.json` and `themes/maison-night.theme.json`. `fixtures/garden/garden.theme.json` is an invented brand that proves any brand works.

```ts
import { validateTheme, compileTheme } from '@supersuit/components/theme'

const problems = validateTheme(record)          // [] when the record is good; else each field and what is wrong
const { css, registryItem, sounds } = compileTheme(record)
```

The same from a terminal:

```bash
npx supersuit-theme build themes/maison-dawn.theme.json --out out/          # maison-dawn.css, .registry.json, .sounds.json
npx supersuit-theme build themes/maison-dawn.theme.json --out out/ --check  # exit 1 naming each output that is not current
npx supersuit-theme build themes/maison-dawn.theme.json --flat              # round 1: every depth setting at zero
npx supersuit-theme build themes/maison-dawn.theme.json --only depth --scope 'html[data-depth="on"]'
npx supersuit-theme --help
```

Exit codes: 0 done, 1 a refused record or an output that differs, 2 usage.

## The app look: `appTheme`, day and night (proposed 2026-12-24)

An app keeps five colours of its own: the page, the ink, quiet text, the accent and a hairline. `appTheme` turns them into every colour role the library paints with, plus the depth, by day and by night. The night is worked out from the same five colours, so each app's night keeps its own hue.

```tsx
import { appTheme } from '@supersuit/components/theme'
import { APPEARANCE_SCRIPT } from '@supersuit/components/appearance/script'
import { AppearanceSync } from '@supersuit/components/appearance'

const look = appTheme({ bg: '#F6F4EE', ink: '#1F2422', muted: '#7C817E', accent: '#2F6B5A', hairline: '#E8E4DA' })

export default function Layout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <style dangerouslySetInnerHTML={{ __html: look }} />
        <script dangerouslySetInnerHTML={{ __html: APPEARANCE_SCRIPT }} />
      </head>
      <body><AppearanceSync />{children}</body>
    </html>
  )
}
```

Then put `<AppearanceChoice />` (with `appearance/styles.css` and `choice-chips/styles.css`) on the Settings page. It offers System, Light and Dark, and keeps the choice on the device.

- **With the style tag alone** the app already follows the device's light or dark mode. The script, `suppressHydrationWarning` and `<AppearanceSync />` add a person's own choice with no flash.
- **Options:** `night` (the app's own night colours, all or some, or `false` for no night), `depth` (0 is truly flat, 1 is the full depth), `display`, `text` and `displayWeight` (the fonts), and `roles` (any role the app sets itself).
- **Fonts.** To keep the app's own type, pass its families: `appTheme(colours, { text: GeistSans.style.fontFamily, display: 'ui-serif, Georgia, serif' })`. `--font-text` and `--font-display` are written only when given; without them the parts draw in the library's own faces.
- **What it promises**, measured in `test/theme/app.test.ts` for five sample apps by day and by night: quiet text reads at 4.5 to 1 on the page, on a card, on a filled ground and on a selected row; an accent icon reads at 3 to 1 on its ground; a switch that is off reads at 3 to 1 against the card; the words on every filled button read at 4.5 to 1; the accent used as text reads at 4.5 to 1.
- **The depth shows only when a theme sets it.** Every part falls back to a flat look with a hairline when the depth variables are absent.
- **One face for one person.** Work out `faceTones(ids)` once, with everyone in the order they joined. Hand `everyone` to `People` and `Faces`, and each person's `tone` to a lone `Face`, a print, a row's `face` lead and the notice list (`tones`).
- **See it:** `npx vite demo/app-look` draws the new parts in five sample apps, by day and by night.

The nine parts that came with it (backdrop, button, card, disclosure, face, home header, prints, switch row, appearance) each have a spec marked proposed, waiting for the maintainer's yes.

## Sound: `@supersuit/components/sound`

One sound engine for every app. It makes each sound in code (no audio files), plays it, and gives the matching haptic. It has no React, so plain JavaScript can import it.

```ts
import { sound } from '@supersuit/components/sound'

sound.install(document, { recipe: theme.sounds })  // the tap listener, the audio unlock and the tap haptic
sound.play('success')
sound.haptic('success')
```

Five moment sounds are on by default: `success`, `error`, `send`, `record-start`, `record-stop`. Four press sounds are off until the person turns on "All interface sounds": `tap`, `toggle-on`, `toggle-off`, `sheet-open`. Three switches are kept on the device: `sounds` (all sounds), `pressSounds` ("All interface sounds") and `haptics`. Read one with `sound.setting('sounds')` and change it with `sound.setSetting('sounds', false)`.

## Depth check: `@supersuit/components/check/depth`

The depth check measures, from the pixels of a screenshot, whether each raised part looks raised at phone size (390 px wide, device scale 3). It fails naming the theme, the part, the measure, the value and the threshold.

```ts
import { partsPage, measureParts, checkDepth } from '@supersuit/components/check/depth'

const html = partsPage(themeCss, { theme: 'maison-dawn', ground: 'light' })   // one page with every raised part
const measures = measureParts(image, rects, 3)                                // image: { width, height, data } RGBA
const failures = checkDepth({ id: 'maison-dawn', ground: 'light' }, measures, bar)
```

This subpath needs no PNG decoder and no browser. The browser helpers are a separate subpath, `@supersuit/components/check/depth/playwright`: `shootParts` (draw the parts page in a page and read back the picture and the rects), `depthCompare` (the flat-beside-compiled crop picture), `decodePng`, `encodePng` and the bar math. They take any page with Playwright's `setContent`, `evaluate` and `screenshot`, so they do not import Playwright. They need `pngjs`, an optional peer: install it to use that subpath.

In this repo:

```bash
npm run check:depth                     # Chromium and WebKit: round 3 passes, round 1 fails, every theme; writes depth-compare/
node scripts/calibrate-depth.mjs --json # measure without judging (calibration)
```

The default bar is `specs/brand-theme/v1/default-bar.json`. It changes only with the maintainer's yes. A brand's own `depthBar` belongs to that brand's owner.

## Usage analytics: `@supersuit/components/usage-analytics`

**Every app built on this library counts its own use, first party, on by default** (Continental Works, 2026-12-04). Each signed-in member's screen views, how long each screen was in sight, the tiles they open and the buttons, forms and searches they use, with the device (phone or computer) and the time, kept in the app's own database and read on an Analytics screen for its admins. **Nothing a person typed is kept**: the tracker never reads a field's value, a search is recorded as `search` with no words, and the server cuts every event back to its known shape (path with no query or fragment, a short control name, a time). No outside analytics service is called. Members read that use is counted (`UsageNotice`).

Four parts, each its own subpath:

| Part | Import | What it does |
| --- | --- | --- |
| The tracker | `@supersuit/components/usage-analytics/tracker` | `<UsageTracker endpoint="/api/usage" />`, once in the signed-in layout. Draws nothing. Hears the router through the history calls, so it needs nothing from Next.js. |
| The door and the store | `@supersuit/components/usage-analytics` | `createUsageIngest({ store, identify })` is a `(Request) => Response` route handler: the member comes from the app's own session (`identify`), never from the phone; a stranger gets 401 and keeps nothing. `firestoreUsageStore(db, collection)` keeps one document per event (with `expireAt`, 400 days on, for a TTL policy); `memoryUsageStore()` is for tests and demo modes. `summarizeUsage(events, { tiles, members, days })` gives the screen's numbers. |
| The Analytics screen | `@supersuit/components/usage-analytics/report` (+ `report/styles.css`) | `<UsageReport summary={...} hrefForDays={(d) => ...} />`: members active of all, tile opens, screens, actions, time, phone share; who used what (days, screens, actions, time, their most used tile, last seen); members not seen; every tile with its opens, and the tiles **never opened**; each day; the busiest screens; the most used buttons and forms. No hooks, so a server component renders it. `<UsageNotice />` is the line every member reads. |
| The check | `supersuit-usage-analytics-check [--repo P]`, or `checkUsageAnalytics` from `@supersuit/components/usage-analytics/check` | Refuses an app missing the tracker, the door, the screen, a members' notice outside the admins' screen, or a home ordered by each person's own use (`resolveMostUsed`; the older `<MostUsedRow>` also counts), and a tracker switched off with a bare `disabled`. Every template puts it in its `living:check`, so analytics cannot go silently missing from any copy. |

**Most used** (0.7.6, asked for 2026-12-04): a row at the top of each person's home, from their OWN use over the last 30 days, re-ranked once a week and never live, so it never shuffles under a thumb. The tile grid below keeps its fixed order. A tile the person pinned holds its place at the front of the row, in pin order, and never moves. `resolveMostUsed({ member, tiles, store, readEvents })` returns the row, reading the events only when the weekly ranking is due; `setPinned(store, member, tile, on)` pins or unpins at once; `firestoreMostUsedStore(db, collection)` keeps one document per member (`ranked`, `computedAt`, `pinned`). `<MostUsedRow items editHref linkAs />` (in `report`) draws it. A tile nobody opened in 30 days is listed on the Analytics screen as a **candidate to delete** (`deleteCandidates` on the summary, from `staleTiles`). The check also refuses a home without `<MostUsedRow>`.

**The owners' controls** (0.7.7): an app's admins own its usage data. `<UsageControls recording action />` on the Analytics screen switches recording off and on and deletes every kept event, through `createUsageControl({ store, settings, authorize, back })`. Recording starts on. With it off, `createUsageIngest({ recording: async () => (await settings.get()).recording })` keeps nothing.

A control whose words are a person's own writing (a row titled with a note) carries `data-usage="<short name>"`, or `data-usage-ignore` to go uncounted. A link is never an action: where it leads is the next view.

## The registry

The `@supersuit` registry gives the parts, the depth utilities, the themes and the sounds to any shadcn app.

```bash
npm run registry             # writes registry.json and public/r/*.json
npm run registry -- --check  # exit 1 naming each output that is not current
```

| Item | Type | What it holds |
| --- | --- | --- |
| `style` | `registry:style` | The 22 owned parts on Base UI (`registry/style/`): shadcn's `base-nova` source with our edits (`scripts/own-parts.mjs`): phone-size targets, each raised part on its depth level, lucide-react icons |
| `depth` | `registry:item` | The eleven depth utilities. They read variables that a theme item sets |
| `theme-maison-dawn`, `theme-maison-night`, `theme-garden` | `registry:theme` | The compiler's item for each record |
| `sounds` | `registry:lib` | `install-sounds.ts`, which installs `@supersuit/components/sound` (`^0.2.0`) |

Every item that uses a depth class depends on `depth`. The build refuses an item whose record or file is missing, names it, and writes nothing.

The registry is built here, on this computer. Its home is `https://components.supersuit.co`, and that host serves it only after its first deploy. Until then, `npx shadcn add` works only against a local copy of `public/r/`.

## Develop

```bash
npm install
npm test                  # vitest and testing-library: every component, plus the library's shape
npm run build             # dist/, checked by scripts/check-dist.mjs
npm run check:consumer    # packs the tarball, installs it under .tmp/, imports each subpath
bash scripts/mutate.sh    # breaks each voice-field rule on purpose; every line must say "caught"
npx vite demo/voice-field # the five states, live, in both themes
npx vite demo/app-shell   # also demo/row, demo/choice-chips, demo/page-header: every state, both themes
npx vite demo/photo-picker # also demo/tile-grid, demo/empty-state; every send is a fake timer, never a network call
```

## Contributing

### Adding a component

1. **Spec first.** Write `specs/<name>/SPEC.md`: its states, sizes, behaviour, words and Maison tokens.
2. **Mockup next.** Put the mockup beside the spec, as an image and its HTML source, every state in both themes.
3. **Get the maintainer's approval.** Write the approval date into the spec and the mockup's file name. No code before this.
4. **Then the code.** Build `src/<name>/` with an `index.ts`, and a `styles.css` if it has styles.
5. **Write the conformance test.** `test/<name>/conformance.test.tsx` renders every state the spec names.
6. **Wire it in.** Add `<name>` to `components` in `src/index.ts`, and add `./<name>` (and `./<name>/styles.css`) to `exports` in `package.json`.
7. **Run `npm run check`.** `test/library.test.ts` fails until steps 1, 2, 5 and 6 are done.

A change to an approved component changes its spec and mockup first, with the maintainer's approval, then the code.

### Releasing

Bump the version in `package.json`, add the CHANGELOG entry, commit, then push a tag: `git tag vX.Y.Z && git push origin vX.Y.Z`. GitHub Actions publishes through npm trusted publishing (OIDC). No token is stored anywhere. See `.github/workflows/publish.yml`.


### Before a release: try it in an app

`node scripts/try-in-app.mjs <app folder> <built package folder>` puts an unreleased build over the app's installed copy, with no change to its lock file. `node scripts/home-size.mjs <built app folder> [route]` prints the JavaScript and CSS a screen sends on its first load; run it on a build of the old code and of the new, and compare.

## License

MIT
