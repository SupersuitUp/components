# Photo picker: the spec

Status: approved by the maintainer (Gary Sheng) on 2026-12-02, with every recommendation in the open questions taken

Pick several photos, see them as a grid, add one caption, and send. Each photo shows its own progress. Only the photos that fail are sent again. On a phone it sits in a sheet; on a desktop, inside the [app shell](../app-shell/SPEC.md), the sheet becomes a dialog and you can drop photos onto it.

- **Mockup:** [approved-2026-12-02.png](approved-2026-12-02.png), from [its HTML source](approved-2026-12-02.html). It shows every state below at phone width (390 px) and desktop width (1440 px, shown at 50%), in Maison Dawn and Maison Night.
- **Plan:** the component library adoption and desktop superarchitecture, approved 2026-12-02 (component 6 of 7).
- **Engineering promise:** `eng:every-screen`.
- **No code before approval.** When approved, the date goes into this line and the mockup's file name.

## Purpose

Five templates each carry their own copy of a photo picker, because the shared one is not exported. They differ in almost everything: the limit (none, 4 or 10), the grid (4 or 5 columns), how one photo is removed (a 44 px button, a 28 px button, a text link, or not at all), what happens when some photos fail, and how big a photo is kept (2000, 2560 or 4096 px). The photo picker is one part for all of them. The app says where the photos go; the part does the picking, the grid, the caption, the sending and the retry.

## Anatomy

1. **Title** (from the app), in the display face: "Add photos".
2. **Add photos button.** Shown while nothing is picked. At least 56 px tall, full width, on `card`, with a 1 px `input` edge, a photo icon and "Add photos". Under it, a hint: "Pick up to 10 at a time."
   - It opens the phone's own photo picker (`<input type="file" accept="image/*" multiple>`). The phone's picker also offers the camera, so there is no second camera button.
3. **Grid.** 4 columns on a phone, 5 in a desktop dialog. 8 px gaps. Each photo is a square, 12 px corners, cut to fill (`object-fit: cover`).
   - **Remove button** on each photo: 44 × 44 px at the top right. What you see is a 24 px `popover` circle with a 14 px ×.
   - **Add more**: the last cell, a 1.5 px dashed `input` edge with a plus and "Add more". Hidden at the limit.
   - **Status strip** while sending, 22 px at the foot of each photo: "Sending" with a 3 px progress line, "Sent" with a tick, or "Not sent" with an alert icon.
4. **Count line**, 14 px `muted-foreground`: "3 photos". It turns into the left-out line or the failure line when needed (see Words).
5. **Caption.** One [voice field](../voice-field/SPEC.md) for the whole batch, single line, that grows. Placeholder "Add a caption, if you want".
6. **Buttons.** Cancel (quiet) and Send (filled `primary`), each at least 48 px tall. The app gives the verb; the part adds the count: "Send 3 photos".

## States

| # | State | What shows |
| --- | --- | --- |
| 1 | Nothing picked | The Add photos button and the hint. |
| 2 | Photos picked | The grid, each photo with its remove button, Add more at the end, the count line, the caption, Cancel and Send. |
| 3 | Over the limit | Ten kept, in the order picked. "2 left out: 10 at a time." in `destructive`. No Add more. |
| 4 | Focus on remove | The remove button shows the ring around its circle. Its name is "Remove photo 2". |
| 5 | Sending | No remove buttons. Each photo has a status strip. Three photos send at once. The button reads "1 of 4 sent" and waits. "Keep this open until it finishes." |
| 6 | Some did not send | "Sent" or "Not sent" on each photo. "2 did not send. The rest are in." Done and "Try 2 again". |
| 7 | All sent | "Sent 4 photos." and Done. The sheet closes on Done, never on its own. |
| 8 | A photo could not be read | The photo is left out. "1 photo could not be read, so it was left out." The rest stay picked. |
| 9 | Kept on this phone (not in version 1) | The connection dropped. "Saved on this phone. They will send when you're back online." Not built in version 1, because it needs on-device storage. See open question 6. |
| 10 | Desktop, photos dragged over | A dashed `accent-ink` drop area fills the dialog: "Drop to add 3 photos". Under it, "Or choose photos from this computer. Up to 10 at a time." |

## Sizes and breakpoints

| Part | Size |
| --- | --- |
| Panel padding | 14 px top, 16 px sides and foot; 12 px between parts |
| Add photos button | at least 56 px tall; radius 16 px; 22 px icon; 16 px semibold text |
| Grid | 4 columns (phone), 5 columns (dialog); 8 px gap |
| Photo | 1:1; radius 12 px; about 82 px on a 390 px phone |
| Remove button | 44 × 44 px tap target; 24 px visible circle; 14 px × with a 2.4 px line; 5 px in from the corner |
| Add more | 1:1; radius 12 px; 1.5 px dashed edge; 20 px plus; 12 px semibold text |
| Status strip | 22 px tall; 11 px semibold; progress line 3 px |
| Count line | 14 px; at least 20 px tall; 16 px icon when it carries one |
| Caption | the voice field: at least 52 px tall, radius 18 px, 17 px text, a 44 px mic |
| Send and Cancel | at least 48 px tall; radius 14 px; 16 px semibold |
| Desktop dialog | the app shell's dialog: 560 px wide, radius 18 px |
| Drop area | at least 180 px tall; radius 16 px; 2 px dashed `accent-ink` |

**Breakpoint.** Below 1024 px the app puts the picker in the app shell's sheet, and the grid has 4 columns. From 1024 px the sheet becomes the shell's 560 px dialog, the grid has 5 columns, and the dialog takes dropped files. The part reads the shell's breakpoint; it has none of its own.

## Behaviour

- **Picking.** The input accepts `image/*` and several files. Photos are added in the order picked, after any already in the grid. A second pick (Add more) adds to the grid; it never replaces it.
- **The limit** is 10 by default (`max`). Picks past the limit are left out, and the count line says how many. It never drops them in silence.
- **A photo the phone cannot open** (a broken file, or a HEIC the browser cannot decode) is left out, and the line says so.
- **Making each photo ready.** Before it sends, a photo is turned the right way up. It is redrawn as a JPEG (quality 0.92, longest edge 4096 px) only when it is not a JPEG or is over 25 MB. A small JPEG is sent as it is.
- **Remove** takes one photo out. Removing the last one goes back to state 1. Remove is not shown while sending.
- **The caption** is one for the whole batch. The part hands it to the app with the photos; the app decides whether it becomes one post or one moment per photo.
- **Sending.** The app gives a `send(photo)` function. The part calls it for three photos at once, shows each photo's progress, and counts sent photos on the button. The panel cannot be closed by a swipe or a scrim tap while it sends; a warning shows before the page is left.
- **Some fail.** Each failed photo is marked "Not sent". "Try {n} again" sends only those. Photos that were sent are never sent twice: each photo carries the same key on every try.
- **Done.** After all are sent the part says so and waits for Done. It calls `onDone()`.
- **Desktop drop.** Files dragged over the dialog show the drop area. Dropped images are added as if picked. Files that are not images are left out, and the line says how many.

### Keyboard, focus and screen readers

- The Add photos button is a `<button>` that opens the hidden input. The input is visually hidden but not `display: none`, so every phone opens it.
- The grid is a `<ul>` named "Chosen photos". Each photo is an `<li>` with an `<img alt="Photo {n}">`.
- Each remove button is a `<button>` named "Remove photo {n}". After a remove, focus moves to the next photo's remove button, or to Add more.
- The count line is `aria-live="polite"`. A failure line is `role="alert"`.
- While sending, the button's name is "{sent} of {n} sent", and each status strip is read with its photo: "Photo 2, sending".
- Focus shows a 2 px `ring` outline. Escape closes the dialog only when nothing is sending.

## Words

| When | Words |
| --- | --- |
| The title (default) | Add photos |
| The button | Add photos |
| The hint under it | Pick up to {max} at a time. |
| Add more | Add more |
| The count line | {n} photos ("1 photo" for one) |
| Over the limit | {n} left out: {max} at a time. |
| A file that could not be read | {n} photo could not be read, so it was left out. ("photos ... were" for more than one) |
| Not an image (desktop drop) | {n} files were not photos, so they were left out. |
| Remove, for a screen reader | Remove photo {n} |
| The grid, for a screen reader | Chosen photos |
| Caption placeholder | Add a caption, if you want |
| Send (the verb comes from the app) | Send {n} photos |
| Cancel | Cancel |
| While sending, on the button | {sent} of {n} sent |
| While sending, the line | Keep this open until it finishes. |
| Status strip | Sending / Sent / Not sent |
| Some failed | {n} did not send. The rest are in. |
| Retry | Try {n} again |
| All sent | Sent {n} photos. |
| Close | Done |
| Kept on this phone (not in version 1) | Saved on this phone. They will send when you're back online. |
| Desktop drop area | Drop to add {n} photos |
| Under the drop area | Or choose photos from this computer. Up to {max} at a time. |

## Maison tokens used

| Role | Use | Dawn | Night |
| --- | --- | --- | --- |
| `popover` | the sheet or dialog; the remove circle; the status strip | `#FAF7F2` | mist 11% into night (raised) |
| `card` | the Add photos button | `#FAF7F2` | mist 8% into night (raised) |
| `input` | the button edge, the Add more dashed edge | `#C5B399` | mist 28% into night |
| `field` | the caption box | `#FFFFFF` | mist 6% into night |
| `foreground` | text, the × | ink `#2A231B` | marble `#F4F1EC` |
| `muted-foreground` | the count line, the hint | `#665B4D` | mist 62% into night |
| `placeholder` | the caption placeholder | pebble `#A39C93` | mist 46% into night |
| `accent-ink` | icons, "Sent", the progress line, the drop area edge | slate `#2B3B50` | bronze `#A8834F` |
| `destructive` | "Not sent", the left-out and failure lines | bad `#9F4B3F` | bad `#E38877` |
| `primary` / `primary-foreground` | Send, Try again, Done | navy / paper | bronze / night |
| `scrim` | behind the sheet or dialog | ink / 34% | abyss / 62% |
| `ring` | focus | slate | bronze |
| Display face | the title | Instrument Serif | DM Serif Display |

## Where it appears today

| App | File | How it is drawn |
| --- | --- | --- |
| Us template | `src/app/components/add-photos-button.tsx`, `upload-sheet.tsx`, `upload-sheet-view.tsx` (`PhotoInput`) | The album. Photos and videos, no limit. A 4-column grid with 8 px gaps and `rounded-xl` corners. A 24 px × inside a 44 px button, "Remove photo {n}". No caption: you pick or make a moment instead. "Add {n} photos". One photo at a time, "Adding {n} of {total}" with a bar. "{n} did not upload" with Retry for only the failed ones. 4096 px, 0.92, always redrawn. |
| Us template | `src/app/components/thread.tsx` | Pictures in a message. At most 4; extra picks are dropped with no word. 80 px squares in a wrapping row. A 28 px ✕, "Remove this picture". The message text is the caption (2000 characters). "Not sent, try again". No progress. |
| Us template | `src/app/components/note-editor.tsx` | Pictures placed into a note, one by one, no grid. "Picture not added: {reason}". |
| First Years template | `src/app/components/several-photos.tsx`, `src/lib/fy/photo-batch.ts`, `src/lib/fy/shrink-image.ts` | "Several photos" on Today. At most 10, with "{n} left out: 10 at a time." A 5-column grid with 4 px gaps and `rounded-lg`. No way to remove one photo, only Cancel. One caption for all, typed only (500), "One caption for all of them"; each photo becomes its own moment. "Share {n} photos", three at once, a strip on each tile, "Try {n} again", "Shared {n} photos." Redrawn at 4096 px only when needed. A "Just us" box. |
| Family template (and the Sheng family app) | `src/app/components/several-photos.tsx`, `src/lib/fy/photo-batch.ts` | The same file as First Years, on the Cowitness screen, without "Just us". |
| First Years template | `src/app/app/letters/letter-form.tsx` | One photo on a letter. A plain, unstyled file input, no preview, no remove. 2000 px, 0.85. |
| First Years template | `src/app/app/growth/growth-actions.tsx` | One photo of a doctor's visit summary, read on the server and not kept. Camera only. |
| Cofounders template | `src/app/expenses/receipt-input.tsx`, `src/app/expenses/new/capture.tsx`, `src/app/expenses/[id]/detail.tsx` | The receipt. One photo, a camera button and a library button, one 80 × 112 px preview, Retake / Choose a photo / Remove as text links. Kept on the phone until it is saved. 2560 px, 0.92. |
| `@supersuit/cowitness` (shared package) | `AddSnap` | One snap: one photo, a 160 px preview, a caption (500), "Send", "Sending {n}%", "Not sent. Try again." Its `PhotoInput` is not exported, which is why each template copies its own. |

Liberty has no photo picker (it only records voice), and Continent only mounts the shared single snap.

### What differs, and what this spec settles

| Difference | Settled by this spec |
| --- | --- |
| Limit: none, 4 or 10; extras dropped in silence or counted | 10 by default, and the line counts what was left out |
| Grid: 4 or 5 columns; 8 or 4 px gaps; 12 or 8 px corners | 4 on a phone, 5 in a dialog; 8 px; 12 px |
| Remove one photo: 44 px button, 28 px button, text link, not possible | A 44 px button with a 24 px circle on every photo |
| Hidden input: visually hidden, or `display: none` (which some iPhones will not open) | Visually hidden, never `display: none` |
| A camera button beside the library button (receipt) | One button; the phone's picker offers the camera |
| Send word: Add, Share, Send, Seal, Save | The app gives the verb; "Send" by default (open question 4) |
| Progress: none, a percentage, "n of total", a strip on each photo | A strip on each photo, and "{sent} of {n} sent" on the button |
| One at a time, or three at once | Three at once |
| Retry all, or only the failed ones | Only the failed ones, with the same key each try |
| When to redraw: always, or only when needed; 2000, 2560 or 4096 px; 0.85 or 0.92 | Only when not a JPEG or over 25 MB; 4096 px; 0.92 |

## Open questions for the maintainer, decided 2026-12-02

Gary approved this spec on his phone on 2026-12-02 with no notes, taking the recommendation in every question below.

1. **The limit:** none (Us album), 4 (Us message) or 10 (First Years)? Recommended: 10 by default, and an app may set its own `max`. The line always says what was left out.
   - **Decided 2026-12-02:** 10 by default (`max`), and an app may set its own. The count line says how many were left out.
2. **One caption or one per photo?** Recommended: one caption for the batch, as in First Years and Us messages. A caption on each photo makes ten photos ten chores.
   - **Decided 2026-12-02:** one caption for the batch.
3. **Is the caption a voice field?** Only the Cofounders receipt takes voice today. Recommended: yes, the [voice field](../voice-field/SPEC.md), so a caption can be said as well as typed, the same as every other box in the apps.
   - **Decided 2026-12-02:** yes, the [voice field](../voice-field/SPEC.md).
4. **The verb on the button:** Send, Share, Add or Save? Recommended: the app gives it, and the default is "Send {n} photos". The words around it ("Sent", "did not send") follow the same verb.
   - **Decided 2026-12-02:** the app gives the verb; the default is "Send {n} photos".
5. **Videos?** The Us album takes videos up to 4 GB. Recommended: photos only in version 1. Videos need their own progress and size rules, and only one app picks them.
   - **Decided 2026-12-02:** photos only in version 1.
6. **Keep photos on the phone until they are sent?** Only the Cofounders receipt does today. Recommended: yes (state 9), the same promise as the voice field: nothing picked is lost when the connection drops or the app closes. It needs on-device storage, so it may ship after version 1.
   - **Decided 2026-12-02:** the promise stands, but state 9 is **not in version 1**: it needs on-device storage, so it ships after version 1. Version 1 keeps the picked photos in the open picker and sends only the failed ones again.
7. **Single photo:** should this part also cover one photo (a receipt, a letter, a snap)? Recommended: yes, as `max={1}`, which shows one larger preview and Retake. The receipt keeps its own reading step around it, and moves to this part at its own move.
   - **Decided 2026-12-02:** yes, as `max={1}`: one larger preview and Retake.
8. **Reorder?** No app lets you reorder today. Recommended: no reorder in version 1. Photos keep the order picked.
   - **Decided 2026-12-02:** no reorder in version 1. Photos keep the order picked.

## Changed 2026-12-03

Additive, found moving the First Years and Us templates onto the library. Every new prop defaults to version 1's behaviour; the approved parts above stand.

- **No caption.** `caption={false}` leaves the caption field out, and every photo sends with an empty caption. With the caption on, `voice` may now be left out: the caption then keeps its draft in memory only. It replaces the First Years template's CSS that hid the field.
- **The server's reason.** When `send` throws an `Error` with a message, the status line says the default words and then the message ("1 did not send. The rest are in. The album is full."). The same reason on several photos is said once. The message is also the failed photo's `title`. A throw with no message, or one that is not an `Error`, keeps the default words. The app's send should throw a message written for the person, never a raw network error.
- **Videos.** `accept` is the input's accept list, `image/*` by default (photos only, as before). `image/*,video/*` takes videos too. A video shows its file name and a video icon on the muted square, read "Video {n}", not a frame, because a frame needs the browser to decode it. A video is not redrawn before it sends and is not checked by the photo decoder. A file outside `accept` (a MIME type, a family such as `video/*`, or an extension such as `.heic`) is left out and counted, with the same line as a file that is not a photo.
- **Camera first.** `capture="environment"` (the back camera) or `"user"` (the front) asks the phone to open its camera straight away, for a "snap it" picker. None by default. A desktop ignores it.
- **The app's own fields.** `fields` is drawn under the caption and above the buttons once something is picked (the First Years "Just us" switch). The app owns what is in it, and its value.

| When | Words |
| --- | --- |
| A video's name in the grid | Video {n} |

## Changed 2026-12-03, again: the Us album upload sheet (0.6.0)

Additive, found moving the Us template's album upload sheet onto the library. Every new prop defaults to the behaviour above; the approved parts and the first change of 2026-12-03 stand, except where this section says it replaces a line.

- **Send held off, with a reason.** `sendBlocked` is a reason in the app's words ("Pick a moment first."). While it is set and not empty, Send does nothing and Try again does nothing. The reason shows in 14 px `muted-foreground` just above the buttons, at the right, next to Send. The button is dimmed and marked `aria-disabled="true"`, never `disabled`, so it stays in the tab order and a screen reader reads the reason with it (`aria-describedby`). Nothing shows before a photo is picked. Clearing it lets Send go.
- **The app hears the picked set.** `onChange(files)` is called with the picked files, in grid order, every time the set changes: an add (after the limit's trim, so only the kept files), a remove (an empty list after the last one) and a Retake. It is not called on the first draw, nor when a photo's sending status changes.
- **A video with no type.** An iPhone often hands over a `.MOV` with an empty type. A file with no type is a video when its extension names one (`.mov`, `.qt`, `.mp4`, `.m4v`, `.hevc`, `.webm`, `.3gp`, `.3g2`, `.mkv`, `.avi`, `.mpg`, `.mpeg`, `.ogv`). It is matched against `accept` by the type its extension names (so `video/*` takes it and `image/*` alone counts it as not a photo), it never goes to the photo decoder (which would call it broken), it is drawn as a video, and `send` gets it with the type its extension names.
- **A poster frame, when the browser can draw one quickly.** This replaces "not a frame" in the first change of 2026-12-03. After a video shows, the part asks the browser for its metadata, seeks to 0.1 s and draws that frame on a small canvas, giving up after 1.5 s. Picking never waits for it. Until it answers, and whenever it gives no frame (iOS Safari often cannot draw one, and an all-black frame counts as none), the tile keeps the video icon and the name. That fallback is the default path; the frame is the extra. When the length is known, the tile shows it at the top left ("0:06", "1:12", "1:02:05") and is read "Video {n}, {length}". An app may give its own `poster(file)`.
- **The caption follows the brand theme.** The caption is the voice field, which draws from its own `--vf-*` variables and so stayed white in Maison Night unless the page also carried `vf-theme-night`. Inside the picker the caption now takes the brand theme's roles (`field`, `card`, `foreground`, `muted-foreground`, `placeholder`, `input`, `border`, `ring`, `primary`, `primary-foreground`), so it is dark in Night, as the token table above says. With no brand theme, it keeps the voice field's own theme.

| When | Words |
| --- | --- |
| Send held off | the app's reason, as given |
| A video's name in the grid, with its length known | Video {n}, {length} |

## Changed 2026-12-03 (sticky actions): the buttons stay in view (0.6.1)

Found moving the Us template's album upload sheet onto 0.6.0: at 390 px the album's own fields (where to add, a title, a date, a place) pushed the Add button below the fold, where the old hand-rolled sheet had kept it in view. The approved parts and both changes of 2026-12-03 stand, except where this section says it replaces a line. No new prop; nothing changes for an app with no fields.

- **The action row.** The status line (the count line, the left-out and failure lines, "Keep this open until it finishes.", "Sent {n} photos."), the reason Send is held (`sendBlocked`) and the buttons are one row at the foot of the part, under the caption and the app's `fields`. This replaces the order in Anatomy, where the count line sat between the grid and the caption. The line keeps `aria-live="polite"`, and a failure line is still `role="alert"`.
- **It sticks.** The row sticks to the foot of the scroll area it sits in (the shell's sheet on a phone, its dialog from 1024 px), at every width, so Send, the reason and the line stay in view while the grid and the fields scroll under it. It draws on the part's background (`popover`), reaches across the part's 16 px side padding, fades the content above it over 12 px, and covers the strip under it (the part's 16 px foot and the phone's safe area, `env(safe-area-inset-bottom)`), so nothing shows beneath the buttons. With nothing picked there is no row: the Add photos button and the hint stand alone, as before.
- **Add more, compact.** Add more is a cell only when it shares a row with photos. When the photos fill their rows (4, 8 on a phone; 5, 10 in a dialog), a cell would start a row of its own, so Add more is a text button at the right of the status line instead: the plus and "Add more", in `accent-ink`, 14 px semibold, at least 44 px tall, with the same name and the same action. Hidden at the limit, as before. Focus after a remove still goes to it when no remove button is left after the removed photo.
- **A play mark.** A video tile that shows its poster frame carries a small play mark in its middle, so the frame reads as a video: a 28 px `popover` circle with a 12 px `foreground` triangle, hidden from a screen reader (the tile is already read "Video {n}, {length}") and never in the way of a tap. A video tile with no frame shows the video icon, which already says so.
- **The default poster lets go of its video** (issue #1). After drawing the frame, or giving up, it removes the video's source and calls `load()` before it frees the file's URL, so the browser makes no more requests against it (Chromium logged `ERR_FILE_NOT_FOUND`).

| Part | Size |
| --- | --- |
| Action row | sticks to the foot of the scroll area; `popover`; 4 px top padding, 8 px between the line, the reason and the buttons; a 12 px fade above it |
| Add more, beside the line | at least 44 px tall; 14 px semibold; an 18 px plus; no edge |
| Play mark | 28 px `popover` circle in the middle of the tile; 12 px triangle |
