# Loading: the spec

One part, `@supersuit/components/loading`, holds the six pieces a screen uses while it waits: the **page loader**, **skeleton rows**, the **busy button**, **step progress**, **slow and offline**, and the **working indicator**. They share one set of timings, one shine and one rule for words, so they live in one folder and one shared module (see "Why one part" below).

Status: approved by the maintainer (Gary Sheng) on 2026-12-03, with every recommendation in the open questions taken

- **Mockup:** [approved-2026-12-03.png](approved-2026-12-03.png), from [its HTML source](approved-2026-12-03.html). The page is responsive: open it at 390 px for the phone layout and at 1440 px for the desktop layout. `?part=page|skeleton|busy|steps|slow|working` shows one piece; `?theme=night` shows Maison Night. The per-piece pictures are beside it: `approved-2026-12-03-<piece>-390.png` and `-1440.png` in Maison Dawn, `-night-390.png` in Maison Night, and the whole page in Night as `approved-2026-12-03-night.png`. Every picture is frozen 2.6 s into its loops (`?shot=1`).
- **Asked for:** the owner, 2026-12-03, after the page loader's words and shine landed in Supertools: the other loading indicators belong in the library, and Pluma specs the whole family.
- **Engineering promise:** `eng:every-screen`.
- **No code before approval.** When approved, the date goes into this line and the mockup's file names change from `draft-` to `approved-`.

## Purpose

Supertools has four page loaders (one retired), a words-only loading line, a sliding bar, a spinner ring, progress toasts and a connection dot, each drawn by hand. The five app templates show "Opening…" in plain text, or nothing. No app has skeleton rows that match the library's `Row`, a button that keeps its width while it works, or a shared rule for when a wait becomes "slow". This family gives every app one way to say "this is on its way", with the same timings and the same words.

## The rules every piece follows

These live in one shared module (`src/loading/timing.ts` when built), never in a copy.

| Rule | Value |
| --- | --- |
| A wait with no words | at most 1 s. After 1 s, every wait shows words. A spinner alone is never on screen for more than 1 s. |
| Words for a screen reader | present from the first frame, in a `role="status"` region, even while out of sight |
| The words wait for the picture | the words come into sight on the first frame the drawing paints, or after 4 s if it never paints |
| The shine | one band of light across words and skeletons, 3.6 s a loop: it travels for the first 70% and rests for the rest |
| Slow | at 8 s with no answer, the words change and Try again shows |
| Offline or away | at once when the device is offline or the request did not reach anything |
| Try again by itself | when the device comes back online, and every 15 s, as the voice field does |
| Arrival | a page the loader waited for fades in over 220 ms; a page the device already had opens at once, with no fade |
| Reduced motion | nothing moves: every drawing shows its finished, still picture, and the shine is off |
| Words | Simplified Technical English: one idea in each sentence, active voice, "did not", no ellipsis, no exclamation marks |

**Loading is not empty, and it is not a failure.** A screen shows a loader until it knows what it has. Then it shows the content, the [empty state](../empty-state/SPEC.md), or the slow and offline state below. The [status line](../empty-state/SPEC.md#anatomy) (approved 2026-12-02) stays the one place that says what happened after a button; this family never repeats it.

---

## 1. Page loader

A drawing in the shape of a page, with one line of words under it, while a whole page is on its way.

### Anatomy

1. **The drawing** (`aria-hidden`), one of three:
   - **Sheets** (the default): three sheets of paper drop onto a stack, and the top one lays out the page's lines. This is the drawing the Supertools review uses today.
   - **Ink:** a skeleton in the page's shape. Each line fills with ink from left to right, one line after the next, with a small nib at the tip of each stroke.
   - **Letter:** a letter folded in three, with a feather seal, opens in two folds into the page, rests open, and folds again.
   - The **pen** drawing (option A of 2026-11-28) is retired. The library does not ship it.
2. **The words**, 17 px `muted-foreground`, one line that may wrap: "Opening the review from your Mac."
3. **Line size** (no drawing): the words alone, with the shine, for a section inside a screen ("Reading what this world runs."). This replaces Supertools' words-only `StateLine` and every "Opening…".

### States

| # | State | What shows |
| --- | --- | --- |
| 1 | Before the picture paints | The words are in the page (`role="status"`, heard at once) at opacity 0. Nothing is seen yet. |
| 2 | Moving | The drawing loops. The words fade in over 400 ms on the frame the drawing paints, then the shine sweeps them. |
| 3 | Picture never paints | After 4 s the words show alone, so a failed stylesheet never leaves a blank screen. |
| 4 | Reduced motion | The drawing shows still and finished (sheets settled, lines laid out). The words show at once, plain, with no shine. |
| 5 | Wide | From a 36rem container: only the top sheet shows, flat and untilted, and its lines grow from 0 ms. Nothing tilts or swings. |
| 6 | Line size | The words only, with the shine, at the section's place. |
| 7 | Arrived | The page replaces the loader and fades in over 220 ms. |
| 8 | Slow, away, offline | See piece 5. |

### Sizes and breakpoints

| Part | Size |
| --- | --- |
| Loader block | padding-top 18 px; 16 px between the drawing and the words |
| Sheets stack | 376 px tall; each sheet 8 px corners, padding 16 px 14 px; tilts −3.2°, +2.4°, 0°; 24 px under the stack for the swing |
| Sheet lines | title 26 px (two lines, 86% and 54%); badge 24 × 72 px, round; text 11 px; heading 17 px; 13 px apart |
| Ink lines | title 26 px; badge 26 × 74 px; text 12 px; heading 18 px; nib 7 px |
| Letter | 372 px tall, three 124 px panels; seal 46 px |
| Words | 17 px on 1.45, at most 42rem wide |
| Line size | 15 px on 1.45, `muted-foreground`, padding 14 px 16 px |

**Breakpoint behaviour.** The loader reads its own width (a container query), never the window's.

- **390 px:** the full drawing in the screen's column, 16 px from each edge.
- **From 36rem (576 px):** one flat sheet, lines growing from 0 ms, at most 42rem wide.
- **From 56rem (896 px), and in the app shell's detail pane at 1440 px:** the 42rem column is centred, where the page's reading column will land, so the page arrives where the lines were.

### Timings

| Drawing | Loop | Notes |
| --- | --- | --- |
| Sheets | 5.6 s | sheets drop 0, 0.14 s, 0.28 s apart; lines grow from 0.3 s, 60–80 ms apart; the stack holds until 88% and is gone by 95% |
| Sheets, wide | 5.6 s | the first line starts at 0 s and is full by 12%; the rest follow it 60–80 ms apart |
| Ink | 5.2 s | each stroke takes 14% of the loop; strokes start 0.2 s apart; inked lines fade at 72–86% |
| Letter | 6.4 s | top fold opens 12–30%, bottom fold 22–40%; it rests open until 68–76%, then folds |
| Words fade in | 400 ms | ease-out, on the first painted frame |
| Shine | 3.6 s | ease-in-out, 70% travel, 30% rest |
| Arrival | 220 ms | opacity only |

### Words

| When | Words |
| --- | --- |
| A page from the device's host | Opening the {thing} from {your Mac}. |
| A page from a server | Opening {the thing}. |
| A section | Reading {what it holds}. ("Reading what this world runs.") |

`{your Mac}` is the host word the app gives: "your Mac", "your PC", or "your computer" until the host has said which (helm-template#177). An app with no host of its own (every template today) uses the server form.

### Keyboard, focus and screen readers

- The loader block carries `aria-busy="true"`. The drawing is `aria-hidden`.
- The words are a `<p role="status">` from the first frame. They change opacity only, never `display` or `visibility`, so a screen reader hears them before they are seen.
- Focus does not move to the loader. When the page arrives, focus stays where it was; the app shell moves focus to the page's heading only when the open item changes (app-shell 0.3.1).

---

## 2. Skeleton rows

Placeholders that match [`Row`](../row/SPEC.md) exactly, while a list is on its way (People, Recurrents, Meetings).

### Anatomy

1. **Lead** (when the real rows have one): a 40 px `skeleton` circle (avatars) or a 40 px `skeleton` square with 12 px corners (icons).
2. **Title bar:** 12 px tall, 6 px corners, centred in the row's 22 px title line.
3. **Second-line bar:** 10 px tall, 5 px corners, centred in the 19 px second line, 2 px under the title line.
4. **End bar** (when the real rows have a time or a count): 32 × 10 px for a time, 22 px round for a count.
5. **Divider:** the row's own 1 px `border` line, from 68 px with a lead or 16 px without.
6. **The words**, after 1 s: one line above the list, 15 px `muted-foreground`, with the shine ("Opening your people.").

### States

| # | State | What shows |
| --- | --- | --- |
| 1 | First second | The skeleton rows alone, with the shine. |
| 2 | After 1 s | The words show above the list. |
| 3 | Avatar lead | Circles, as People and Meetings use. |
| 4 | Icon lead with a time | Squares and an end bar, as Recurrents uses. |
| 5 | No lead | Bars only; the divider starts at 16 px. |
| 6 | Reduced motion | Still bars, no shine. |
| 7 | Arrived | The real rows take the same places. Nothing moves, because every height matches. |
| 8 | Slow, away, offline | See piece 5. The skeleton stays; the words change. |

### Sizes and breakpoints

| Part | Size |
| --- | --- |
| Skeleton row | at least 60 px tall; padding 8 px 12 px 8 px 16 px; 12 px gap (the row's own) |
| Title bar widths | a fixed cycle: 62%, 48%, 70%, 54%, 40%, 66%, 58%, 44% of the text column |
| Second-line bar widths | 38%, 52%, 30%, 46%, 56%, 34%, 42%, 50% |
| How many | as many as fill the first screen, at most 8: 8 on a 390 × 844 phone, 8 in a 1440 × 900 list pane |
| Words line | 15 px on 1.45, padding 0 16 px 10 px |

The widths are a fixed cycle, never random, so a screenshot is the same every time and the list does not flicker on a re-render.

**Breakpoint behaviour.** As `Row`: none of its own.

- **390 px:** the rows sit in the `card` list with 18 px corners, as the real rows will.
- **1440 px:** the rows fill the 360 px list pane edge to edge, on `background`, with no card. The detail pane shows the page loader (piece 1) only after the person picks a row; before that it shows "Nothing open".

### Timings

| What | Time |
| --- | --- |
| Shine | 3.6 s, the same keyframes as the words' shine, one band across the whole list (not one per row) |
| Words | after 1 s |
| Arrival | none: the rows replace the skeleton in place, with no fade, so a fast list does not blink |

### Keyboard, focus and screen readers

- The list is a `<ul aria-busy="true">`. Each skeleton row is an `<li aria-hidden="true">`, so a screen reader hears no empty rows.
- The words line is `role="status"` and in the page from the first frame at opacity 0, as the page loader's words are.
- When the rows arrive, `aria-busy` goes to `false`, and nothing else is announced.

---

## 3. Busy button

A button that shows it is working, keeps its width, and takes one tap. It is the button half of the approved status line pair: the status line under it says what happened.

### Anatomy

1. **The button**, any of the app's kinds (filled `primary`, quiet), at least 44 px tall.
2. **Its idle label** ("Send") and **its working word** ("Sending"), stacked in one grid cell. The hidden one is `visibility: hidden`, so the button is always as wide as the wider of the two. Nothing measures, and nothing jumps.
3. **The status line** under it, from `@supersuit/components/empty-state`, unchanged.

### States

| # | State | Button | Status line |
| --- | --- | --- | --- |
| 1 | Idle | "Send" | idle (keeps its 44 px) |
| 2 | Working | "Sending", the same width; `aria-disabled` and `aria-busy`; a second tap does nothing | spinner and "Sending" |
| 3 | Done | back to "Send" | tick and "Sent.", gone after 4 s |
| 4 | Failed | back to "Send", ready | "That did not send." in `destructive`, and Try again |
| 5 | Failed, no connection | back to "Send" | "No connection. Your words are still here." and Try again |
| 6 | Long label | "Approve and send" and "Sending": the button keeps the long label's width | as above |

### Sizes and breakpoints

| Part | Size |
| --- | --- |
| Button | the app's own button: at least 44 px tall; 16 px side padding; 15 px semibold |
| Working face | the same fill; the label at 0.82 opacity; the cursor `progress` |
| Status line | the approved status line, 8 px under the button |

**Breakpoint behaviour.** The button has no breakpoint. In a phone sheet's footer it fills the width; in a desktop dialog it sits at the right, at its own width.

### Behaviour

- **One tap.** The button blocks a second tap from the first one (0 ms), before anything is awaited. It is `aria-disabled`, not `disabled`, so it keeps focus and stays in the tab order.
- **The working word shows at once and holds for at least 400 ms**, so a fast save reads as a word and not a flicker.
- **The button never shows the result.** On done or failed it goes back to its label at once. The status line says what happened, so there is one place to read it and one Try again.
- **Nothing typed or picked is cleared** by a failure (the status line's rule).

### Words

| When | Button | Status line |
| --- | --- | --- |
| Working | Sending / Saving / Approving | Sending / Saving / Approving |
| Done | Send (its label) | Sent. / Saved. / Approved. |
| Failed | Send (its label) | That did not send. |

No ellipsis on the working word (the status line's rule, 2026-12-02).

### Keyboard, focus and screen readers

- The button is a `<button>` with `aria-busy="true"` and `aria-disabled="true"` while it works. Its name is the working word, so a screen reader that lands on it hears "Sending, busy".
- The status line's live region announces each change; the button announces nothing of its own.
- Enter and Space do nothing while it works.

---

## 4. Step progress

How far a job with steps has got: "4 of 12", with a thin bar. A job with no known count has its own form.

### Anatomy

1. **The count**, 15 px semibold `foreground`, tabular figures: "4 of 12".
2. **What it is doing** (optional), 15 px `muted-foreground`, after the count: "Reading transcripts".
3. **The bar**, 4 px tall, 2 px corners: a `border` track and an `accent-ink` fill.
4. **The result line** when it ends: a done line or a failure, in the status line's style.

**Unknown count:** the same anatomy. The count says "{n} done so far", or "Working" before the first one, and a 30% `accent-ink` segment slides across the track.

### States

| # | State | What shows |
| --- | --- | --- |
| 1 | Known count | "4 of 12", "Reading transcripts", the bar a third full. |
| 2 | Nearly done | "11 of 12". |
| 3 | Done | A tick, "12 of 12. Done.", the bar full. The line stays until the person leaves (a job is not a toast). |
| 4 | Some failed | "11 of 12 done. 1 did not finish." in `destructive` with the alert icon, and "Try the 1 again". |
| 5 | Unknown count, none yet | "Working" and the sliding segment. |
| 6 | Unknown count, some done | "Working. 4 done so far." and the sliding segment. |
| 7 | Reduced motion | The fill jumps with no easing. The unknown bar shows a still segment at the left; the words carry the change. |

### Sizes and breakpoints

| Part | Size |
| --- | --- |
| Block | 8 px between the line and the bar |
| Count and doing | 15 px on 1.4; 8 px between them; the doing text ends in an ellipsis on one line |
| Bar | 4 px tall; 2 px corners |
| Unknown segment | 30% of the track |
| Try again | the status line's 44 px pill |

**Breakpoint behaviour.**

- **390 px:** full width of its card or column.
- **1440 px:** at most 32rem wide, in the content column or the detail pane. In a list row it takes the row's second line, at the row's width.

### Timings

| What | Time |
| --- | --- |
| Fill | 300 ms ease-out to each new value |
| Unknown segment | 1.4 s a pass, ease-in-out (the voice field's and the Supertools take page's slide) |
| Announce | at most once each 10 s, and always at the end |

### Words

| When | Words |
| --- | --- |
| Known count | {n} of {total} |
| Unknown, none yet | Working |
| Unknown, some done | Working. {n} done so far. |
| Done | {total} of {total}. Done. |
| Some failed | {done} of {total} done. {failed} did not finish. |
| Retry the failed | Try the {failed} again |

### Keyboard, focus and screen readers

- The bar is `role="progressbar"` with `aria-valuemin="0"`, `aria-valuemax="{total}"`, `aria-valuenow="{n}"` and `aria-valuetext="4 of 12, reading transcripts"`. An unknown count leaves out `aria-valuenow` and `aria-valuemax`.
- The count line is `aria-live="polite"`, but the part updates its text for a screen reader at most once each 10 s, so 200 small steps do not become 200 announcements. The end is always announced.

---

## 5. Slow and offline

What a loader says when the answer is late, when the host is not answering, and when the device is offline.

### Anatomy

1. **The loader** that was already showing (a page loader, skeleton rows, or a line), unchanged in place.
2. **New words** in the loader's words line.
3. **Try again**: the status line's 44 px pill, under the words.
4. **A second line** (offline and away), 14 px `muted-foreground`: when it tries again by itself.
5. **Saved copy** (when the app has one): a 1 px `border` note above the content, 14 px, with Try again at its right.

### States

| # | State | When | What shows |
| --- | --- | --- | --- |
| 1 | Waiting | 0–8 s | The loader's own words. |
| 2 | Slow | at 8 s, no answer yet | "Still opening. {Your Mac} may be asleep." and Try again. The drawing keeps moving. |
| 3 | Away | the request reached nothing (no answer, a 502 or 504) | "{Your Mac} is not answering. It may be asleep or offline." Try again, and "This phone tries again every 15 seconds." The drawing stops, still. |
| 4 | Busy | the host answered "not now" | "{Your Mac} is busy. This phone tries again in a moment." The drawing keeps moving. |
| 5 | Offline | the device is offline | "This phone is offline. The page opens when the connection comes back." No Try again: nothing can work until then. The drawing stops. |
| 6 | Late | the app's own wait ran out, and the host did answer slowly | the app's words for "this needs longer" ("That needs more than a quick answer."). Never "away". |
| 7 | Saved copy | away or offline, and the device has an earlier copy | The copy shows, under "Showing what this phone saved at 9:41. {Your Mac} is not answering." and Try again. |
| 8 | Back | the answer arrives in any state | The page arrives as usual (piece 1, state 7). Nothing says "Back online". |

**Away is not busy, and neither is late** (helm-template#198). Away: nothing answered, which is the network or sleep. Busy: the host answered "not now", which a moment fixes. Late: the app stopped waiting, and the host may still be working. Each has its own words.

### Sizes and breakpoints

| Part | Size |
| --- | --- |
| Words | the loader's own words line (17 px under a drawing, 15 px in a line or above skeleton rows) |
| Second line | 14 px on 1.4, 4 px under the words |
| Try again | the status line's pill: at least 44 px tall, fully rounded, 14 px semibold, 12 px under the words |
| Saved copy note | 14 px on 1.4; padding 10 px 12 px; 12 px corners; `card` fill, 1 px `border` edge; 16 px under it |

**Breakpoint behaviour.** None of its own: it sits where the loader sits. In the desktop detail pane it is centred in the 42rem column; on a phone it is in the column, left-aligned with the words.

### Timings

| What | Time |
| --- | --- |
| Slow | 8 s after the request started |
| Try again by itself | at once on the `online` event, then every 15 s while away |
| Busy retry | after 3 s, then every 15 s |
| A Try again tap | starts the wait again from 0 s; the words go back to the loader's own words |

### Words

The host word is the app's (`your Mac`, `your PC`, `your computer`). The device word is "This phone" on a phone and "This computer" on a desktop browser. An app with no host of its own uses the server forms.

| When | With a host (Supertools) | With a server (templates) |
| --- | --- | --- |
| Slow | Still opening. {Your Mac} may be asleep. | Still opening. The connection may be slow. |
| Away | {Your Mac} is not answering. It may be asleep or offline. | This did not load. The server is not answering. |
| Away, second line | This phone tries again every 15 seconds. | This phone tries again every 15 seconds. |
| Busy | {Your Mac} is busy. This phone tries again in a moment. | The server is busy. This phone tries again in a moment. |
| Offline | This phone is offline. The page opens when the connection comes back. | (the same) |
| Saved copy | Showing what this phone saved at {time}. {Your Mac} is not answering. | Showing what this phone saved at {time}. |
| Button | Try again | Try again |

### Keyboard, focus and screen readers

- The words line is the loader's own `role="status"` region, so each change is heard once. Away and offline are not `role="alert"`: nothing the person did failed.
- Try again is a `<button>` named "Try again". It does not take focus when it appears.
- The saved copy note is `role="note"`.

---

## 6. Working indicator

A small live mark and the time it has run, for a background job or a supersession that is running. It sits at the end of a [`Row`](../row/SPEC.md), so it fits the planned "What is running" tab.

### Anatomy

1. **The mark**, 8 px:
   - **Running:** an `accent-ink` dot with a ring that grows from it and fades.
   - **Starting:** an `accent-ink` ring with no fill.
   - **Waiting on you:** an `accent-ink` ring with no fill and a 2 px dot in it.
   - **Quiet:** a `placeholder` dot, still.
   - **Finished:** an 14 px tick in `accent-ink`.
   - **Stopped:** a 14 px alert circle in `destructive`.
2. **The words**, 13 px `muted-foreground`, tabular figures: "Running · 4 min".

### States

| # | State | Mark | Words |
| --- | --- | --- | --- |
| 1 | Starting | ring | Starting on {your Mac} |
| 2 | Running, under a minute | dot and growing ring | Running · just started |
| 3 | Running | dot and growing ring | Running · 4 min |
| 4 | Running, over an hour | dot and growing ring | Running · 1 h 12 min |
| 5 | Waiting on you | ring with a dot | Waiting on you · 12 min |
| 6 | Quiet | still dot | No word for 25 min |
| 7 | Finished | tick | Finished 9:41 |
| 8 | Stopped | alert circle | Stopped 9:41 (in `destructive`) |
| 9 | Reduced motion | the dot, with no ring | as above |

### Sizes and breakpoints

| Part | Size |
| --- | --- |
| Inline | 8 px mark; 6 px gap; 13 px on 18 px |
| Ring | grows from 8 px to 20 px |
| In a row | the row's end item: it never shrinks; the row's title gives way first |
| Tick and alert | 14 px, stroke 1.7 |

**Breakpoint behaviour.** None of its own. On a phone it is the row's end item; on a desktop list pane, the same. In a bar (a screen header) it shows the mark only below 360 px of free room, and the words in its `title`.

### Timings

| What | Time |
| --- | --- |
| Ring | 2 s a loop, ease-out |
| Elapsed time | updates every 30 s; whole minutes; "just started" under 1 min |
| Quiet | after 10 minutes with no output from the job |

### Words

| When | Words |
| --- | --- |
| Starting | Starting on {your Mac} / Starting |
| Running | Running · {elapsed} |
| Waiting on you | Waiting on you · {elapsed} |
| Quiet | No word for {elapsed} |
| Finished | Finished {time} |
| Stopped | Stopped {time} |

Elapsed reads "just started", "4 min", "1 h 12 min". A time follows the app's own format ("9:41", "Tue").

### Keyboard, focus and screen readers

- The mark is `aria-hidden`. The words are text in the row, so the row's name ends with them ("Weekly review, recurrent, running, 4 minutes").
- The ticking time is never announced. A change of state (starting to running, running to finished or stopped) is announced once through one polite live region per list, not per row.

---

## Maison tokens used

| Role | Use | Dawn | Night |
| --- | --- | --- | --- |
| `background` | the screen behind a loader | ground `#F3E5D5` | night `#17171A` |
| `card` | a sheet, the letter's panels, the saved copy note, the list card | `#FAF7F2` | mist 8% into night (raised) |
| `skeleton` | skeleton bars and leads, the drawings' text lines | dune `#E6D6C2` | mist 13% into night |
| `foreground` | the drawings' title lines (16% into `card`), the step count | ink `#2A231B` | marble `#F4F1EC` |
| `muted-foreground` | loader words, the second line, the working indicator's words | `#665B4D` | mist 62% into night |
| `secondary` | the drawings' badge pill | sand `#EADCC9` | mist 20% into night (raised) |
| `accent-ink` | the ink nib, the step bar's fill, the live mark, the tick | slate `#2B3B50` | bronze `#A8834F` |
| `primary` / `primary-foreground` | the letter's seal; a filled busy button | navy / paper | bronze / night |
| `border` | the step bar's track, row dividers, the saved copy edge | `#D9CDBB` | mist 12% into night |
| `placeholder` | the quiet mark | pebble `#A39C93` | mist 46% into night |
| `destructive` | a stopped mark, failed steps | bad `#9F4B3F` | bad `#E38877` |
| `shadow` | the sheets' drop shadow | ink / 8% | black / 30% |
| depth `sheen.color` | the shine's band: `muted-foreground` 30% into it | white | white |

Supertools draws its lines in a fixed `#a88f6c` mixed into `#f3ede3`, which is Dawn only. The library uses `skeleton`, so every drawing works in Night.

## What it replaces

| Where | File (helm-template, origin/main a59d32a2) | Becomes |
| --- | --- | --- |
| Supertools | `helm2/src/lib/page-loading.tsx` (`PageLoading`, `useArtShown`, `artPainted`, `LoaderWords`, `ART_WAIT_MS`) | piece 1, its shared module |
| Supertools | `helm2/src/golden/sheets-loading/`, `ink-loading/`, `letter-loading/` | piece 1's three drawings |
| Supertools | `helm2/src/golden/pen-loading/` | retired, not moved |
| Supertools | `helm2/src/tile-apps/reviews/review-loading.tsx` and `.css` (the wide flat sheet) | piece 1's wide state |
| Supertools | `helm2/src/review-loading/options.tsx` (the options page) | the library demo `demo/loading/` |
| Supertools | `helm2/src/golden/state-line/state-line.tsx` (`loading` and `away`) | piece 1's line size and piece 5; `empty` is already the empty state |
| Supertools | `helm2/src/golden/toast/toast.tsx` (`progress` toasts) | piece 4 or piece 6 at the place the job started (no toasts, 2026-12-02) |
| Supertools | `helm2/src/golden/where-indicator/where-indicator.tsx` | stays (see the open questions) |
| Supertools | `helm2/src/golden/waiting-list/waiting-list.tsx` ("Starting on your Mac" in a row) | piece 6's starting state, at the row's end |
| Supertools | `helm2/src/claim/claim.tsx`, `helm2/src/personal/personal.tsx` ("Opening…") | piece 1, line size |
| Supertools | `helm2/src/styles.css` `.slide` (the take page's bar) | piece 4, unknown count |
| Templates | lists with no loading state, or "Opening…" | pieces 1 and 2 |

Each file is read again at its move.

## Why one part

The library's rule is one folder for each component, and a component is one import. These six share one module of timings, one shine and one set of words, and the empty state already set the pattern of one part holding two pieces (2026-12-02). Six folders would copy the shared module into six places or make a seventh. So it is one part, `@supersuit/components/loading`, with two stylesheets: `styles.css` for the small pieces (skeleton rows, busy button, step progress, slow and offline, working indicator, the line size) and `page-loader.css` for the three drawings, so an app that draws only a busy button does not load the drawings. This is open question 1.

## Open questions for the owner

Each carries Pluma's recommendation.

1. **One part or six?** Recommended: one part, `loading`, with two stylesheets, as above.
2. **Which drawings does the library ship?** Recommended: sheets as the default, with ink and letter as variants an app may pick. The pen is retired.
3. **When is a wait "slow"?** Recommended: 8 s. Most reads from an awake Mac land under 2 s, and 8 s is long enough that a person already wonders.
4. **The live mark's colour.** Maison has no green. Supertools shows a green dot for "Mac connected". Recommended: `accent-ink` (slate in Dawn, bronze in Night) for running, with no new token. Green can come back if a theme adds a `live` role.
5. **Skeleton words after 1 s.** Recommended: yes, one line above the list ("Opening your people."), so no wait goes past 1 s without words. The other choice is a skeleton with no words at all.
6. **The tile grid's skeleton.** Its approved skeleton (2026-12-02) is still. Recommended: the tile grid takes this family's shine in its next minor version, so every skeleton moves the same way. This changes an approved spec, so it is a "Changed" section there.
7. **The connection dot in Supertools' bar** ("Mac connected", "Mac busy", "Mac slow to answer", "Mac away", "3 waiting to send"). No template has one. Recommended: it stays in Supertools until a second app needs it; then it becomes a seventh piece here, with piece 5's words.
8. **The other loading states found in Supertools,** and where each goes. Recommended: as listed.
   - The words-only loading line (`StateLine` "loading"): piece 1, line size.
   - "Opening…" in `claim.tsx` and `personal.tsx`: piece 1, line size, with no ellipsis.
   - The ask card's "late", when its own wait runs out: piece 5, state 6.
   - "Starting on your Mac" in a waiting row: piece 6, starting.
   - Progress toasts: piece 4 or piece 6 where the job started.
   - The take page's sliding bar: piece 4, unknown count.
   - The recorder's spinner ring and the voice box held while it writes down words: they stay in the voice field, which owns them.
   - The photo picker's per-photo strip: it stays in the photo picker, and takes piece 4's bar from the shared module.
   - A reload onto a new build (`stale-chunk.ts`): nothing new on screen; the page loader's words show while it reloads.

---

## Changed 2026-12-03

Additive, found moving the Us template onto 0.7.0: its covenant Save and Send buttons are 48 px pills, and the busy button drew only its own 44 px button with 14 px corners. Approved by the maintainer (Gary Sheng) on 2026-12-03, after it shipped in 0.7.1, on his review board: "Gary keeps it". (An earlier line here quoted an approval he had not given; that line was wrong.) The approved parts above stand.

- **The busy button takes the app's own button look.** `look="app"` with the app's `className`: the app's class sets the size, the corners, the fill and the type, and the library's size, corner, fill and type rules step aside (they revert out of the library's layer, so a property the app does not set falls to the app's base, never to 44 px and 14 px). `kind` does not apply.
- **The library keeps the behaviour:** one tap, the width kept (both words in one cell), the working word with no ellipsis, `aria-busy` and `aria-disabled`, the 400 ms hold, and the status line under it.
- With no `look`, nothing changes.

## 7. Quill loader (approved 2026-12-14, Lift by default)

Status: approved by the owner (Gary Sheng) on 2026-12-14, who picked **Lift** on a board as the default loader after watching all six motions. His words for the piece: "that can be the default loading indicator ... that feather pen with like some helpful text at the bottom. And also think it should be charming and funny as well sometimes as well, not just informative." On the reading round: "Shouldn't we come up with like a reading one then? Like if it's like reading your computer or whatever, shouldn't they like almost like be like a superseded laptop being like read somehow?" He saw that the brand kit's `single-device-hero` no-go refuses a hero showing the laptop alone, and chose Lift anyway: a small loader showing his computer being read is an approved exception to that no-go, recorded in the kit.

- **Default:** `lift`, exported as `DEFAULT_QUILL_MOTION`. A loader with no `motion` draws Lift and its reading lines.
- **The other five stay as named options** (`write`, `fill`, `float`, `skim`, `leaf`): like the page loader's three drawings, the family ships options and one default. Nothing here drops an option the owner did not pick.
- **Charming lines are on by default** (one in four, never two in a row), as he asked.

### Anatomy and sizes

`QuillLoader` centres the approved medium Pluma mark over one line. This is the cut-nib mark from the Universe, distinct from the retired pen drawing of 2026-11-28. Each instance owns its gradients and cut mask. The six pairs of vane paths keep their original colours. The shaft and nib stay bronze. Leave room for the whole gesture, including the lifted tip and the last ripple.

| Size | Drawing | Words |
| --- | --- | --- |
| `page` (default) | About 108 px of visible mark in a 156 × 168 px stage | Centred below, 17 px |
| `inline` or `QuillLine` | About 25 px of visible mark in a 36 × 39 px stage | Beside the mark, 15 px, 8 px gap |

Use DM Sans 400 with the system sans fallback and the theme's muted foreground. Import both `@supersuit/components/loading/styles.css` and `@supersuit/components/loading/quill-loader.css`. No focus moves to the loader.

### Motions

- **Write** (3.6 s). The nib traces two loops in bronze, lifts off the page and returns while the signature fades. The pen and the stroke share one path. Run `node scripts/quill-stroke.mjs` after changing that path.
- **Fill** (4.2 s). Six context streaks arrive in order from blue to orchid. Each brings up one pair of faint vane sections. Light crosses the completed feather once before the colour recedes.
- **Float** (4.8 s). The nib traces a figure eight. A bead gathers, drops and spreads into a ring as light passes up the vane.

### Reading directions

Use these when Supersuit reads the operator’s computer. The lit laptop under the nib comes from the Universe’s `prison-to-suit-sequence`, freedom-site f565d05. Keep the frame, light and three lines small enough to leave the feather in front. Each instance owns its light gradients. At rest the nib sits over the lit screen with all three lines visible.

- **Skim** (`skim`, 4.5 s). Follow each line from left to right, lifting on the return. Each line darkens under the nib.
- **Lift** (`lift`, 4 s, the default). A folded page rises from the screen, gathers at the nib and sends light up the vane.
- **Leaf** (`leaf`, 5.4 s). Three files fan out. The nib taps documents, people and conversations in turn before the files fold away.

The reading motions use `QUILL_READING_LINES` and default to “Reading your computer”. Pass `host="your Mac"` for “Reading your Mac”. Keep `QUILL_LINES` for Write, Fill and Float. Use `lines` or `words` to match the actual scope of a read.

### States

Pass `wait` and `onRetry` from piece 5 (`useLoadWait`). As with `PageLoader`, the app owns the request and its retry policy. The host, device, late message and labels pass through.

| State | Picture and words |
| --- | --- |
| Waiting | Show the words when the drawing paints, with the shared 4 s fallback. Server-only markup shows them with the drawing. |
| Reduced motion | Finished mark, first line and static dots at once. No rotation or shine. |
| Slow after 8 s | Keep the gesture. Replace the rotation with the slow message and Try again. |
| Busy | Keep the gesture. Explain the automatic retry. |
| Away | Still mark, host message, 15 s retry sentence and Try again. |
| Offline | Still mark and the offline message. No retry button. |
| Late | Keep the gesture. Show the app's late message and Try again. |
| Loaded | Replace the loader with its children. Fade in over 220 ms only after a wait, immediately with reduced motion. |

### Words and announcements

Keep the lines in `src/loading/quill-lines.ts`. Start with three helpful lines, then one charming line about the pen or its work. Repeat with no adjacent charming lines. The seed picks a starting point in each list. Substitute the app's host for `{host}`, falling back to “the server”. Supply task-specific `lines` when the screen knows the work, or pin one line with `words`. Keep the lines plain, without a final full stop, ellipsis, exclamation mark or long dash.

Every 2.4 s the old line fades out for 200 ms. Only then does the new line rise and fade in for 300 ms. The three breathing bronze dots are decoration, never an ellipsis in text. Hide the rotating line and dots from assistive technology. Keep the first line in a visually hidden polite status region. Only a real change of wait state warrants a new announcement.

Regenerate the original paths with `node scripts/extract-quill.mjs`. After building the library, `node scripts/build-quill-preview.mjs` writes the offline comparison. Use `?only=write&shot=1.8` for a still at a specific second.

### Answered 2026-12-14

1. Which gesture leads on pages and in lines: **Lift**, at both sizes.
2. Charming lines on by default: **yes**.
3. Clearest reading gesture at phone size: **Lift**.
4. Inline reads: **Lift too**, the same gesture as the page.
