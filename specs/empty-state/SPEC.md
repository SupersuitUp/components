# Empty state and status line: the spec

One part, `@supersuit/components/empty-state`, holds both pieces: `EmptyState` and `StatusLine` (decided 2026-12-02).

Status: approved by the maintainer (Gary Sheng) on 2026-12-02, with every recommendation in the open questions taken

Two small parts that every screen needs. The **empty state** says what a list will hold when it has nothing yet: "Nothing yet". The **status line** sits under the button that started an action and says what happened: "That did not send. Try again".

- **Mockup:** [approved-2026-12-02.png](approved-2026-12-02.png), from [its HTML source](approved-2026-12-02.html). It shows every state below at phone width (390 px) and desktop width (1440 px, shown at 50%), in Maison Dawn and Maison Night.
- **Plan:** the component library adoption and desktop superarchitecture, approved 2026-12-02 (component 7 of 7).
- **Engineering promise:** `eng:every-screen`.
- **No code before approval.** When approved, the date goes into this line and the mockup's file name.

## Purpose

Six apps draw these by hand, with fourteen different empty-state patterns between them and no shared part. An error is red in two apps (in two different reds), ink or muted in two, and cold blue in one. Failures are marked `role="alert"`, `role="status"`, `aria-live`, or nothing. Success stays on screen in four apps and hides itself in two. These two parts give every app one way to say "there is nothing here" and one way to say "that did not work, try again".

## Anatomy

**Empty state, compact** (inside a section of a screen):

1. **One line**, 15 px `muted-foreground`, left-aligned with the section's text. No icon, no button.

**Empty state, full** (a whole list, or a whole pane):

1. **Icon** (optional): a 56 px `muted` square, 18 px corners, with a 26 px `accent-ink` line icon. In a desktop pane, 64 px with a 30 px icon.
2. **Title**, 24 px in the display face, `foreground`. 26 px in a desktop pane.
3. **Line** (optional), 15 px `muted-foreground`, at most 20rem wide. It says what will appear here, or how to start.
4. **One button** (optional), filled `primary`, at least 44 px tall. Never two.

Everything is centred. The app shell's empty detail pane ("Nothing open") is this part at its pane size.

**Status line** (under the button that started an action):

1. **Icon**, 18 px: a spinner while working, a tick when done, an alert circle when failed.
2. **Words**, 14 px, wrapping to a second line if needed.
3. **Try again** (failed only): a 44 px pill button at the right, on `card`, with a 1 px `input` edge.

The line always keeps at least 44 px of height, even when empty, so nothing on the screen moves when it appears.

## States

| # | Part | State | What shows |
| --- | --- | --- | --- |
| 1 | Empty | Compact | "Nothing yet." under a section heading. |
| 2 | Empty | Full | Icon, "No meetings yet", and a line saying what will appear. |
| 3 | Empty | Full, with one action | Icon, "Nothing written yet", a line, and "Write a reflection". |
| 4 | Empty | No results | "Nothing matches that yet" and "Try fewer words." No icon, so it is not mistaken for an empty list. |
| 5 | Empty | Long words | The title and line wrap, still centred. |
| 6 | Empty | Desktop pane | "Nothing open" and "Pick a meeting on the left to see it here." at pane size. |
| 7 | Status | Idle | Nothing shows. The line keeps its 44 px. |
| 8 | Status | Working | A spinner and "Saving". The button waits and cannot be pressed twice. |
| 9 | Status | Done | A tick and "Saved.". It goes after 4 seconds. |
| 10 | Status | Failed | An alert icon and "That did not save." in `destructive`, and Try again. |
| 11 | Status | Failed, no connection | "No connection. Your words are still here." and Try again. Focus shows the ring. |
| 12 | Status | Long line | The words wrap. Try again stays at the right, the same size. |

## Sizes and breakpoints

| Part | Size |
| --- | --- |
| Compact line | 15 px on 1.45; padding 14 px 16 px |
| Full block | padding 36 px 24 px; 8 px between parts; 10 px above the button |
| Icon square | 56 px, radius 18 px, icon 26 px (pane: 64 px, radius 20 px, icon 30 px) |
| Title | 24 px display face, line height 1.15 (pane: 26 px) |
| Line | 15 px on 1.45; at most 20rem (320 px) |
| Button | at least 44 px tall; radius 14 px |
| Status line | at least 44 px tall; 14 px on 1.4; 8 px gap; icon 18 px; spinner 16 px with a 2 px line |
| Try again | at least 44 px tall; 16 px side padding; fully rounded; 14 px semibold |

Every tap target is at least 44 × 44 px.

**Breakpoint behaviour.** Neither part has a breakpoint. They fill the width they are given.

- On a phone, a full empty state sits inside the list's `card`.
- On a desktop, in a list-and-detail screen, the list pane shows the full empty state at its top, and the detail pane shows the pane size, centred both ways.
- The status line sits under its button at every width, never as a toast.

## Behaviour

**Empty state**

- **The app gives the words.** The part has a default title, "Nothing yet", and no default line.
- **Compact or full** is the app's choice: compact inside a section that is one of several (a home column), full when the list is the whole screen.
- **The button** runs the first step ("Write a reflection"). It is never "Refresh" or "Learn more".
- **Loading is not empty.** An app shows its loading skeleton until it knows the list is empty, then this part.

**Status line**

- **It follows one action.** The app sets its state: `idle`, `working`, `done` or `failed`, with words.
- **Working:** the line shows the spinner and one word, with no ellipsis ("Saving", "Sending"). The app keeps the button from being pressed twice.
- **Done:** the line shows the tick and a past-tense line ("Saved.", "Sent."). It goes back to idle after 4 seconds. A done that needs the person to read more (a full success screen) is the app's own screen, not this line.
- **Failed:** the line shows the alert icon, the words in `destructive`, and Try again. It stays until the next try. Try again runs the same action again with the same input. Nothing typed or picked is cleared by a failure.
- **No connection** is its own failure: "No connection. Your words are still here." The app chooses it when the browser is offline or the request never reached the server.
- **No toasts.** A confirmation such as "Link copied" is a done line beside its button.

### Keyboard, focus and screen readers

- **Empty state:** the title is a `<p>` (not a heading), so an empty list does not add to the page's outline. The icon is `aria-hidden`.
- **Status line:** the line is an `aria-live="polite"` region that is always in the page, so a screen reader hears each change. A failure also sets `role="alert"` on its words.
- **Try again** is a `<button>` named "Try again". After a failure, focus stays where it was; the alert is heard without moving it.
- **Focus** shows a 2 px `ring` outline, 2 px outside the Try again pill and the empty state's button.

## Words

The app gives the words for each screen. These are the defaults and the patterns every app follows.

| When | Words |
| --- | --- |
| Empty, default title | Nothing yet |
| Empty, a list of things | No {things} yet |
| Empty, the line | What will appear, and how: "A recording lands here once your machine archives it." |
| No results | Nothing matches that yet |
| Desktop pane (from the app shell) | Nothing open. Pick a {thing} on the left to see it here. |
| Working | Saving / Sending |
| Done | Saved. / Sent. |
| Failed | That did not {verb}. ("That did not save.", "That did not send.") |
| Failed, no connection | No connection. Your words are still here. |
| Retry button | Try again |

The rules for these words:

- Write "did not" and "could not", never "didn't" or "couldn't".
- A failure says what did not happen, then that nothing was lost, when that is true.
- No ellipsis on a working word. No exclamation marks. A done line ends with a full stop.
- Never lowercase a whole line ("nothing here yet").

## Maison tokens used

| Role | Use | Dawn | Night |
| --- | --- | --- | --- |
| `card` | the list card an empty state sits in; the Try again pill | `#FAF7F2` | mist 8% into night (raised) |
| `muted` | the icon square | oat `#EFE4D6` | mist 11% into night |
| `accent-ink` | the empty-state icon, the tick, the spinner's arc | slate `#2B3B50` | bronze `#A8834F` |
| `foreground` | the title, a done line | ink `#2A231B` | marble `#F4F1EC` |
| `muted-foreground` | the line, the compact line, a working line | `#665B4D` | mist 62% into night |
| `destructive` | a failed line and its icon | bad `#9F4B3F` | bad `#E38877` |
| `border` | the spinner's track | `#D9CDBB` | mist 12% into night |
| `input` | the Try again pill's edge | `#C5B399` | mist 28% into night |
| `primary` / `primary-foreground` | the empty state's button | navy / paper | bronze / night |
| `ring` | focus | slate | bronze |
| Display face | the title | Instrument Serif | DM Serif Display |

## Where it appears today

**Empty states**

| App | Files (a sample of each pattern) | How it is drawn |
| --- | --- | --- |
| Cofounders template | `src/app/inbox/inbox-list.tsx`, `src/app/components/home-news.tsx`, `next-actions.tsx`, `signals-section.tsx`, `usage-founders.tsx` (`Empty`); `src/app/meetings/meetings-list.tsx`, `src/app/reflections/reflections-list.tsx`; `src/app/components/asset-search.tsx`, `search-groups.tsx` | Three patterns. A 14 px muted line in a home section ("Nothing yet."). A 16 px serif muted line at the top left of a list, with the button outside it ("No meetings yet. A recording lands here once a co-founder's machine archives it."). A centred 17 px serif "Nothing matches that yet." Plus the app shell's "Nothing open" pane, the only one with an icon. |
| Continent template | `src/app/deals/page.tsx`, `src/app/page.tsx`, `src/app/sheets/page.tsx`, `src/app/components/feed-view.tsx` | Two patterns. A 14 px muted line ("No deals here yet."). A 15 px feed line written all in lowercase ("nothing here yet. when a pluma posts ..."). |
| Us template | `src/app/components/excerpts-list.tsx`, `poems-list.tsx`, `notes-list.tsx`, `home-tabs.tsx`, `hidden-drawer.tsx`, `verses-list.tsx`, `covenant-list.tsx`, `activity-list.tsx` | Four patterns. Centred 17 px serif ("Nothing here yet."). Centred 14 px sans ("No hearts here yet."). A card with a 19 px serif title and a button inside it (verses). A left-aligned 14 px line ("Nothing yet. When something new is here, it shows up here too."). |
| Family template | `src/app/story/page.tsx`, `src/app/search/asset-search.tsx`, `you-shared.tsx` | Two patterns. A plain muted paragraph, and a centred "Nothing matches that yet." One list draws nothing at all when empty. |
| First Years template | `src/app/app/feed/feed-days.tsx`, `week/[weekStart]/page.tsx`, `activity/activity-screen.tsx`, `milestones/page.tsx`, `doctor/page.tsx` (`None`), `month/[month]/montage.tsx` | Two patterns. A muted paragraph under the heading ("No moments yet.", "Nothing marked yet. {child}'s first one will show up here."). One centred line ("Nothing was shared this month."). |
| Liberty app | `src/components/HistoryStrip.tsx`, `src/components/Rhythm.tsx` | One pattern: a centred 14 px grey line ("Nothing yet today. The first word is waiting."), and one all lowercase ("no entries yet"). |
| `@supersuit/cowitness` (shared) | `SnapsArchive` | A centred 17 px serif line. Each app passes its own words ("Nothing witnessed yet."). |

**Status lines**

| App | Files (a sample) | How it is drawn |
| --- | --- | --- |
| Cofounders template | `src/app/components/thread.tsx`, `src/app/agenda/[id]/item.tsx`, `src/app/reflections/writer.tsx`, `src/app/components/usage-action.tsx`, `src/app/expenses/new/capture.tsx` | An inline line under the button. Failure is `role="alert"`, 14 px, `DANGER` `#a33a3a`: "That did not send. Try again." Working is the button's own text ("Saving"), sometimes a line with an ellipsis ("Sending recording…"). Success stays. Retry is mostly the words "Try again" with no button. A full success screen after saving an expense. |
| Continent template | `src/app/components/thread.tsx`, `feed-actions.tsx`, `preview-toggle.tsx`, `copy-link.tsx` | The same failures as Cofounders. One failure has `role="status"` and no colour. A button that turns into "Try again". The only toast in this family: "Link copied", at the bottom, hiding after 1.8 seconds. |
| Us template | `src/app/components/note-editor.tsx`, `thread.tsx`, `verse-share.tsx`, `covenant-list.tsx`, `listening-journal.tsx`, `upload-sheet-view.tsx`, `item-link-button.tsx` | Red `#9a3b3b`, a different red. Failures marked `alert`, `status`, `aria-live` or nothing. Some failures muted, one with a question mark ("That did not save. Try again?"). "Saving" and "Saving…" both used. An autosave "Saved" that hides after 1.5 seconds. Three toasts, at different places and for different times. Retry as a filled button, a pill, or underlined words. |
| Family template | `src/app/components/reply-bar.tsx`, `pair-form.tsx`, `several-photos.tsx` | No danger colour at all: failures are muted or ink. "That did not send. Try again." |
| First Years template | `src/app/app/letters/letter-form.tsx`, `visit-form.tsx`, `caption-editor.tsx`, `feed/feed-days.tsx` | No danger colour: failures are `role="alert"` in ink. "That did not save. Try again." A button that reads Save, then Saving, then Saved. "Could not load more. Tap to try again." |
| Liberty app | `src/components/Capture.tsx`, `Rhythm.tsx`, `Wisp.tsx` | Failures in cold blue, with no role: "That didn't save. Try once more." Success is one gold word over the whole screen ("Kept."), for 1.6 seconds. No retry button. |
| `@supersuit/components` (shipped) | `src/voice-field/toast.tsx` (`VoiceToasts`) | A toast that hides after 4 seconds. No app uses it outside the voice field. |

### What differs, and what this spec settles

| Difference | Settled by this spec |
| --- | --- |
| Empty alignment: left or centred | Compact is left-aligned; full is centred |
| Empty type: 14 px sans, 16 or 17 px serif, default size | Compact 15 px; full 24 px display title and a 15 px line |
| Icon in an empty state: only the desktop pane | Optional in a full empty state; never in compact or no results |
| A button inside or outside the empty state | Inside, one at most |
| Words: "Nothing yet." / "No {things} yet." / lowercase | "Nothing yet" by default, "No {things} yet" for a list; never all lowercase |
| Error colour: `#a33a3a`, `#9a3b3b`, muted, ink, cold blue | `destructive`, with an icon so it does not rest on colour |
| Roles: `alert`, `status`, `aria-live`, none | A live region always present; `role="alert"` on a failure |
| "did not" or "didn't"; "Try again", "Try again?", "Try once more" | "did not"; "Try again" |
| "Saving" or "Saving…" | "Saving", no ellipsis, with a spinner |
| Success stays, or hides after 1.5 or 1.6 seconds | Hides after 4 seconds, as the shipped toast does |
| Retry: words only, a pill, a filled button, underlined words | A 44 px Try again pill that runs the same action |
| Toasts for copying a link, in three places and three timings | No toasts; a done line beside the button |

## Open questions for the maintainer, decided 2026-12-02

Gary approved this spec on his phone on 2026-12-02 with no notes, taking the recommendation in every question below.

1. **The colour of a failure:** red, muted, or ink? Family and First Years have no red at all. Recommended: Maison's `destructive` (`bad`), always with the alert icon, so it reads as a failure without relying on colour.
   - **Decided 2026-12-02:** Maison's `destructive`, always with the alert icon.
2. **A button for Try again, or only the words?** Cofounders writes "Try again." and expects you to press the first button again. Recommended: a real Try again button that repeats the same action, so the person does not have to work out what to press.
   - **Decided 2026-12-02:** a real 44 px Try again button that repeats the same action.
3. **Does a done line hide itself?** Recommended: yes, after 4 seconds, the same time as the shipped toast. A failure stays until the next try.
   - **Decided 2026-12-02:** yes, after 4 seconds. A failure stays until the next try.
4. **Toasts:** keep them for "Link copied"? Recommended: no toasts. The confirmation is a done line beside the Copy link button, where the eye already is.
   - **Decided 2026-12-02:** no toasts. A confirmation is a done line beside its button.
5. **Centred or left-aligned empty states?** Recommended: centred for a full empty state (a whole list or pane), left-aligned for the compact line in a section, so it lines up with the section's other text.
   - **Decided 2026-12-02:** centred for a full empty state, left-aligned for the compact line.
6. **An icon in every full empty state?** Today only the desktop pane has one. Recommended: optional, and the app's tile icon when used, so an empty list looks like the tile it came from. No icon for no results.
   - **Decided 2026-12-02:** optional, and the app's tile icon when used. No icon for no results.
7. **"did not" or "didn't"?** Recommended: "did not". Five of six apps write it, and it reads plainly to someone who reads English as a second language.
   - **Decided 2026-12-02:** "did not".
8. **The working word:** on the button ("Saving") or on the line? Today it is usually the button's text. Recommended: both. The button keeps its own word and waits; the line carries the spinner, so a screen reader hears "Saving" from the live region.
   - **Decided 2026-12-02:** both. The button keeps its own word and waits; the line carries the spinner.

## Changed 2026-12-24

Status of this section: proposed 2026-12-24, waiting for the maintainer's yes. The text above stands.

- **The icon's ground** reads `--icon-ground`, with `muted` as the fallback.
- **Depth.** The action button takes `--sheen-primary` and `--btn-primary`. Pressed, it moves down by `--press-move` and takes `--press`. **The depth shows only when the theme sets it.** `appTheme` sets it, and so does any theme that sets the depth variables. With none set, each rule below falls back to the look it had before.
- Test: `test/empty-state/conformance.test.tsx`, "Changed 2026-12-24".
- **Reduced motion.** With reduced motion the pressed action does not move down.
