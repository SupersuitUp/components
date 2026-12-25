# Changelog

## 0.9.1 (2026-12-25)

- **The app's own name in the desktop side menu wraps onto a second line.** A name of two words was cut off
  ("Liberty Isla..."). Nothing for an app to change.

## 0.9.0 (2026-12-24)

The app look: day and night worked out from an app's own five colours, nine new parts, and depth in the existing ones.
The nine new specs and the changes to the older parts are proposed and wait for the maintainer's yes
(`specs/<name>/SPEC.md`, each with `proposed-2026-12-24.png`).

**What an app must know**

- **The depth shows only when the theme sets it.** An app that uses `appTheme`, or a theme that sets the depth variables
  (`--elev-1` to `--elev-3`, `--btn-primary`, `--btn-accent`, `--btn-quiet`, `--press`, `--press-move`, `--well`, the four
  `--sheen-*`), gets raised cards and keys that sink. An app that sets none of them keeps the flat look it had, apart
  from the few changes listed under "Shows in every app".
- **Two headings changed.** The small headings in the notice list ("Today", "Earlier") and the notice settings are
  15 px semibold in sentence case. They were 12 px capitals.
- **New subpaths**, each with its own `styles.css`: `appearance` (and `appearance/script`, safe on a server), `button`,
  `card`, `disclosure`, `face`, `home-header`, `prints`, `reactions`, `switch-row`. `appTheme` is in `@supersuit/components/theme`.
- **How an app adds dark mode:**
  1. In `<head>`, first: `<style dangerouslySetInnerHTML={{ __html: appTheme(colours) }} />`, with the app's five
     colours (`bg`, `ink`, `muted`, `accent`, `hairline`).
  2. In `<head>`: `<script dangerouslySetInnerHTML={{ __html: APPEARANCE_SCRIPT }} />`, so a person's choice is on the
     page before the first paint.
  3. `suppressHydrationWarning` on `<html>`, which that script marks with `data-appearance`.
  4. `<AppearanceSync />` once in the layout. It draws nothing; it follows the device and other tabs.
  5. `<AppearanceChoice />` on the Settings page: System, Light or Dark, kept on the device.

  With step 1 alone, the app already follows the device's light or dark mode. `appTheme(colours, { night: false })`
  gives the day alone.

- **On a desktop every page starts at the same left edge.** A page without `wide` sat in the middle. Its header now runs as
  wide as on a wide page, so the title, the bell and More never move. An app that set `ruleWidth` for a centred column
  can drop it.
- **A list beside its detail shows one bell and one More**, in the top right corner. Nothing to do: `pane="list"` and
  `pane="detail"` say which header is which.
- **A screen's one button may be quiet**: `actions={[{ ..., main: false }]}`. In a list pane that is a plain icon. A long
  desktop title now gives way to the buttons, and a button stands clear of the bell's count.
- **Inside the detail pane `--ss-gutter` is 0**, on a desktop. The pane has its own edge. Remove any class that undid the
  second step in.

**New**

- **theme:** `appTheme(colours, options)` returns one stylesheet: the day on `:root`, the night for a device in dark
  mode, and the same night for a person who chose Dark. The night page takes the hue of the app's own ink, so no two
  apps share one black; an app may hand in its own night colours. Quiet text is moved toward the ink only as far as it
  must be to read at 4.5 to 1 on the page, a card and a filled ground, and an accent fill is deepened only until its
  words read. Also exported: `appThemeVars`, `nightOf`, `readable`, `fillOf`, `wordsOn`. Measured for five sample apps,
  by day and by night, in `test/theme/app.test.ts`.
- **appearance:** `AppearanceChoice`, `AppearanceSync`, `useAppearance`, `setAppearance`, `APPEARANCE_SCRIPT`,
  `APPEARANCE_KEY`. System is the default and follows the device; Light and Dark stay put. The choice is the device's
  (`localStorage`, key `app.appearance`), and a device that refuses storage keeps it for the visit.
- **button:** `Button` and `ButtonRow`. Five looks (`main`, `accent`, `second`, `quiet`, `danger`), three sizes, none
  shorter than 44 px, a count, and busy. A link when it has an `href`.
- **card:** `Card`, raised or a well, with a picture, a heading, one quiet line, its buttons, and one quiet control in
  the corner.
- **disclosure:** `Disclosure`, a heading that opens anything under it. The row's `Fold` stays the part for rows.
- **face:** `Face`, `Faces` and `People`, with `faceTone`, `faceTones` and `initialsOf`. Each person has one of eight
  fixed colours, worked out from their id.
- **choice-chips:** `ChipLinks`, a filter whose choice is in the address: links that look like chips, with a count or a flag.
- **home-header:** `HomeHeader`, the top of an app's home: the name in three sizes, a line, round buttons and the bell.
- **home-header:** `more`, the app's own menu, always the last of the buttons. An app that handed its menu in with the bell moves it here.
- **prints:** `Prints`, up to three photo prints in a stack with the face of who shared on the corner.
- **reactions:** `Reactions`, what people gave a thing. At rest it is the given ones as small chips and one smiley; the
  picks wait in a tray that opens on that same row, so it covers no words. The app owns the picks and the rule for any other emoji (`readEmoji`).
- **switch-row:** `SwitchRow` and `SwitchList`. The whole row is the switch, and a failed save is said in place. A switch
  that is on takes `--switch-on` and `--switch-dot-on` from `appTheme`: a white dot by day, a dark one on a glowing track
  at night, 3 to 1 at least.
- **app-shell:** `person.face` draws the signed-in person in the side menu as their face. `wide` lets a desktop page grow to 78rem. `ShellBody` holds what is under a header. The shell sets
  `--ss-gutter` (16 px, 32 px from 1024 px), which the page header and the home header read.
- **voice-field:** `tools` puts an app's own small buttons inside the box, beside the mic (add a picture). Its recorder comes from `@supersuit/suggest-a-change` 0.6 to 0.9, so an app that uses any of them installs
  one copy of it, never two.
- **backdrop:** `<Backdrop />`, first in `<body>`, puts soft light behind a whole app in its own colours, by day and by
  night. It drifts by `transform` alone, stands still under reduced motion, and no text reads worse on it. `appTheme` now
  also writes `--light-1` to `--light-3`; where a text colour stood right at its limit on the page, it is a shade deeper.
  An app's own `body { background }` hides it: set the page colour on `html` alone.
- **app-shell:** a sheet on a phone holds a Close that a screen reader or a switch can find. It is not drawn. A test that
  reads every button in an open sheet finds one more.
- **demo:** `npx vite demo/app-look` draws the parts together in five sample apps, by day and by night.

**Depth in the existing parts** (each falls back to its old look when the theme sets no depth)

- **row, tile-grid, notice-settings, push-opt-in:** cards take `--sheen-surface` and `--elev-1`.
- **choice-chips:** a chip is a raised key (`--raised`, `--btn-quiet`) that sinks; the track is a `--well`.
- **page-header, empty-state, push-opt-in:** the filled button takes `--sheen-primary` and `--btn-primary`.
- **app-shell, page-header:** the sheet, the dialog and the More menu take `--elev-3`.
- **row, tile-grid, empty-state:** an icon's ground reads `--icon-ground`, then `--muted`.

**Shows in every app, with or without depth**

- **notice-list, notice-settings:** the heading change above. In the notice settings a heading also has 22 px above it
  and 10 px under it (was 18 px and 8 px).
- **notice-settings:** the selected option of each three-way switch is a raised key with ink words, was an accent block; the
  quiet hours switch looks like the switch row's; and the sections sit on the page's edge (`--ss-gutter`), so an app that
  padded its wrapper on a desktop takes that padding out.
- **page-header:** a desktop title row has at most one filled button. Of two or more actions, mark the main one with
  `main: true`; the rest, or all when none is marked, are quiet keys. One action is filled, as before.
- **usage-analytics/report:** the members' notice is under the report (was above it), facts are joined by commas (were
  middle dots), the sections are raised cards, the 7, 30 and 90 day links are 44 px chips, and nothing is under 13 px.
- **row:** the note under a row is 13 px (was 12 px).
- **push-opt-in:** the card's ground is `card` (was `muted`), and its buttons have 14 px corners (were pills).
- **app-shell:** the desktop dialog has 22 px corners (was 18 px).
- **page-header:** the phone title has 14 px under it (was 12 px).
- **tile-grid:** a tile's press takes 120 ms (was 150 ms).
- **choice-chips:** the chosen segment has a light top line and a slightly stronger shadow.

**Fixed while writing the tests**

- **button:** a busy button that is a link could still be pressed. It now drops the press and carries `aria-busy` and
  `aria-disabled`, as a busy button does.
- **home-header:** an action marked `external` now opens in a new tab as a plain link, as it does in the page header.
- **app-shell:** `ShellBody` was written but not exported, so an app could not import it. It is exported now.

**Settled on 2026-12-24 after the first pass, and proposed with the rest**

- **theme, fonts:** `appTheme` wrote `--font-display: inherit` and `--font-text: inherit`. On a variable that does not
  mean "the page's font": it made the variable empty, and every part fell back to the library's own faces. Each is now
  written only when the app passes `display` or `text`. **An app that wants its own type passes its families**, such as
  `text: GeistSans.style.fontFamily`.
- **face:** `faceTones` gives colours in the order handed in, and no longer sorts. **Hand in everyone in the order they
  joined**, and nobody's colour changes when someone joins. `People` takes `everyone`, as `Faces` does, so a home that
  draws the freshest person first does not recolour anyone. A photo that fails to load gives way to the initials.
  `person.initials` draws letters the app already has. `Faces` takes `words` (`and`, `more`, `nobody`).
- **row:** a `{ face }` lead draws an app's `<Face>` at 40 px, with the badge at its bottom right.
- **notice-list:** each avatar is the person's `Face`, in their own colour, where every avatar was the same dark
  circle. `avatar` may carry `id` and `name`; the list takes `tones`. **An app must now import `face/styles.css` with
  the notice list.**
- **prints:** `words.voiceNote` replaces "A voice note".
- **button:** a count is read after the words with a comma ("See what is new, 3"), never joined to the last word.
- **switch-row, theme:** the off track reads a new role, `--track-off`, then `--input`. `appTheme` sets it at 3 to 1 or
  better against the card, with the white thumb at 3 to 1 or better on it, by day and by night.
- **theme:** quiet text also reads at 4.5 to 1 on a selected row (`--secondary`); in one sample app it was 4.34. An
  accent icon reads at 3 to 1 on its ground; in one sample app it was 2.83. `depth: 0` is truly flat: no sheen, no
  shadow, no ledge under a button, and a hairline where a card or a quiet button was raised.
- **empty-state, push-opt-in:** with reduced motion a pressed button does not move.
- **home-header:** the name no longer balances its lines, which split "A Made-up Family" at its hyphen. The bell is
  first among its buttons, as in the page header.

**Known, not fixed here** (each is an open question in its spec)

- **prints:** a long slip shows part of a sixth line under the ellipsis.
- **Page header: no jump on a desktop.** Inside the app shell the server sends the phone's header at every width, and a slow
  load showed it on a desktop before the title row replaced it. The stylesheet now draws it as the title row from the
  first paint. An app changes nothing. A header in the shell carries `data-in-shell` (and `data-deep` for a crumb).

**Added 2026-12-25**

- **Reactions** take `face`, so a chip shows who gave it, and `addOnly`, the smiley alone at the end of a line.
- **Notice settings** take a `group` for each kind. A tile with several kinds is one row that opens.
- **The analytics report says things the way a person does:** "Dec 12", "2 people, 6 screens", "Inside Cowitness",
  "New note". It showed "12-12", "2 people, 6", "/cowitness/demo-snap-3" and "button: New note". An app that changed the
  days before handing them over takes that out. `PageUsage` and `ActionUsage` carry `who`, the members they count.
- **Digits in a Georgia heading have their full height.** Georgia's 0 reads as the letter o. `appTheme` gives the ten
  digits to a serif already on the device wherever a display family falls back to Georgia.
- **A switch that is on has a white dot at night too**, on a track deep enough to show it.
- **A main button that is not ready is its own colour, faded.** It was a grey block.
- **A row of chips that scrolls fades at the edge.**
- **A row of buttons** never breaks a word: a button gets no narrower than its longest one.
- **App shell:** a page with nothing on it but an empty state shows it in the middle of the window on a desktop.
- **Home header:** an action with `inMenu` leaves on a desktop, where the side menu holds it.

## 0.8.3 (2026-12-18)

- **loading:** the laptop in the quill loaders keeps a real laptop's shape, 16 wide for 10 tall; it was drawn about 2.3 wide
  for 1 tall. Skim follows the new screen lines. Lift stays the default (the owner, 2026-12-18).

## 0.8.2 (2026-12-18)

- **loading:** the quill loader's hidden status line no longer widens the page (Supertools measured 542 px at a 390 px
  phone), and the three dots stay on the same row as the last word of a long line.

## 0.8.1 (2026-12-14)

- **loading:** the generated quill mark's header names its place in the brand universe, never the universe's repo,
  so a template that vendors the file passes its private-words check. The mark's bytes are unchanged (same SHA256).

## 0.8.0 (2026-12-14)

- **loading:** piece 7, the quill loader (`QuillLoader`, `QuillLine`, `quill-loader.css`): the golden Pluma quill
  (medium, extracted byte for byte from the universe by `scripts/extract-quill.mjs`) looping in six motions.
  Write, Fill and Float keep their 24 lines. Skim, Lift and Leaf read the Universe laptop with eight
  reading lines. Both rotations show one charming line in four, on by default. **Lift is the default**
  (`DEFAULT_QUILL_MOTION`), picked by the owner on 2026-12-14; the other five stay as named options. Spec section 7,
  approved 2026-12-14.

## 0.7.24 (2026-12-13)

- **page-header:** `ruleWidth` (a CSS length) draws the line under the desktop title row at most that wide, centered,
  so a thread page's line no longer runs past its 640 px column at 1440 px (ContinentalWorks/cofounders-template#28).
  Without it the line spans the row, as before.

## 0.7.23 (2026-12-12)

- **usage-analytics/check:** the fifth part is now a home ordered by each person's own use (`resolveMostUsed` called
  from the app's own source: their pinned tiles first, then their ranking), so an app can drop the Most used row. Gary,
  2026-12-12: "just default sort tiles/rows by usage with exception to pinned tiles". `<MostUsedRow>` still counts, so
  an app not yet moved keeps passing. The problem now reads "Home not ordered by use".

## 0.7.22 (2026-12-09)

- **voice-field:** a kept take has a Save button (a download arrow, "Save recording to this device") between its length
  and remove, so a recording a send keeps refusing (a server limit, a bug) can always be kept as a file. The file is
  `recording-<date>-<time>.<ext>` from the take's own type. `VoiceFieldWords.download` is optional; older word sets
  keep the default wording.

## 0.7.21 (2026-12-08)

The 0.7.20 review of the recorded state in every app (Us, Day Ones, Cofounders): the strip sat left of the words, the
play button touched its edge, and the waveform was short at 320 px and sparse at 1440 px.

- **voice-field:** the kept take's strip starts where the words start and ends where Send ends, both 16 px in from the box's edges (multiline padding is now 12 px 16 px, was 12 px 8 px
  8 px 16 px, so Send no longer sits 8 px from the corner); the
  "Send the recording too" chip starts where the words start too. Both sat 8 px left of the words.
- **voice-field:** the play button sits 8 px in from the strip on the left, top and bottom (it was 6 px, tight to the edge).
- **voice-field:** the waveform fills its row between play and the length at any width: as many 3 px bars, 3 px apart,
  as fit, each the tallest of the take's peaks in its stretch (read at 256 points, resampled with `resampleBars`).
  The bars are centred in their row, and a quiet stretch draws a 9 px bar, never a dot; remove's drawn cross ends 8 px in from the strip's right, as play sits 8 px in on the left; the words' ink starts 16 px under the strip. It was 32 fixed bars, half of
  them hidden under 300 px. New export: `resampleBars(bars, n)`, `PEAK_READINGS`.
- **voice-field:** in a box too narrow for the check, the mic and Send on one row (under 290 px inside; Send sits against the mic's 44 px target, so a 294 px box keeps one row), the box still
  takes one more row than at 390 px: the check on its own, the mic and Send right under it. Moving the mic and Send up
  beside the words was tried and squeezed a reply to five lines at 320 px; fitting one row needs shorter default words
  or a smaller chip, which is a design call (filed).
- Measured in a real browser at 320, 390 and 1440 px, in Chromium and WebKit: `npm run check:layout`
  (test/voice-field/strip.spec.ts).

## 0.7.20 (2026-12-08)

- **voice-field:** the take in the box draws the posted bubble's waveform: 32 bars of 3 px, 3 px apart, never stretched,
  with the length in 15 px type right after them. Before, 26 bars stretched to fill the row and the take and the bubble
  read as two different things.
- **voice-field:** the "Send the recording too" check never breaks its words. It sits beside the mic and Send where they
  fit one row; in a box too narrow for that it takes its own row, with the mic and Send on the right of the row under it.
  At 390 px it read "Send the recording / too" with room to spare, and at 320 px it ran to three lines.
- **voice-field:** the take row may shrink below its waveform's width, so at 320 px the waveform clips and the remove
  button stays inside the box.
- **voice-field:** in a box too narrow for the check, the mic and Send on one row, the take's waveform draws every
  other bar (16), so it shows whole bars instead of clipping.

## 0.7.19 (2026-12-08)

- **voice-field:** fixes #7. With "Send the recording too" showing, the status note ("Will send when you're back online", or the clock while a second take records) was squeezed into the gap between the check and the mic: at 390 px it wrapped one word a line and sat over the mic. While the check shows, the box carries `data-asking` and the note takes its own row under the mic and Send; the check holds the left and pushes them right.

## 0.7.18 (2026-12-08)

- **voice-field:** a held-microphone take whose recorder the phone already ended by itself (a call, the app put away), or that errors instead of stopping, still answers `stop()` at once with what was recorded, never a wait. Found moving Co-witness's witnessing session onto `heldMicTake`, whose Next must never hang.

## 0.7.17 (2026-12-08)

- **voice-field:** `heldMicTake(stream, { mimeType })` records in the format a screen asks for, so a screen that already keeps its takes in one format (Co-witness's resend vault) stays in it. Additive.

## 0.7.16 (2026-12-08)

- **voice-field:** hands-free takes on a held microphone (SPEC, new behaviour line). `openMic()` asks for the microphone at once, inside the press, with the voice constraints (`MIC_CONSTRAINTS`); `heldMicTake(stream, { onChunk? })` is a `startTake` that records on that stream and never closes it, so a screen can record one take after another with no press for each (Co-witness's live witnessing session, which kept a second recorder of its own until now). Each take runs the same chunk loop as every take, and `onChunk` hands each second to a screen with its own resend store. Additive.
- **voice-field:** now depends on `@supersuit/suggest-a-change` ^0.6.1, whose `recordStream` is the one chunk loop both take kinds run on. `startTake` is unchanged.

## 0.7.15 (2026-12-08)

- **voice-field:** an unsent note came back for the next member who signed in on the same browser, words and kept recording ready to send under their name (SupersuitUp/cowitness#12). A field given `member` now keeps its draft and takes under that member's own id (`memberFieldId`), so another member opens an empty box. What was kept with no member named is shown to nobody and deleted. `forgetMemberDrafts(store, member)` deletes one member's drafts, takes and audio at sign-out and leaves everyone else's. Additive: a field without `member` is unchanged.

## 0.7.14 (2026-12-08)

- **voice-field:** at 320 px the "Send the recording too" check pushed Send onto a row of its own, at the left of the box. The check now leaves room for the mic and Send and wraps its words instead, so all three stay on one row at every width. Found in the 320 px proof of the family template.

## 0.7.13 (2026-12-08)

The voice field can ask whether to send the recording (spec states 6 to 8, approved by Gary 2026-12-08). Additive: nothing changes for an app until it passes `attachRecording`.

- **voice-field:** `attachRecording: 'ask'` keeps each take as `keepAudio` does and draws a "Send the recording too" check under the words while a take is in the box, ticked by default (`attachDefault`). Unticked, the take stays in the box faded (0.45) and can be ticked back, and Send hands the app `{ text, audio: [] }`; once that resolves the takes leave the device. A send that fails keeps them. A reply that was only typed has no take and no check. The words are `words.attach`. `keepAudio` is unchanged.
- **voice-field:** the demo shows states 6 to 8.

## 0.7.12 (2026-12-07)

- **voice-field:** under React StrictMode (every Next.js development build) a kept take never showed in the box: the field's mounted flag stayed false after StrictMode's second mount, so what it read back from the store was dropped. It is set again on mount (#6). Production builds were not affected.

## 0.7.11 (2026-12-07)

The voice field can keep the recording. Additive: nothing changes for an app until it passes `keepAudio`.

- **voice-field:** `keepAudio` keeps each take with the words. A take that became words stays on the device, in the box with play and remove, and `onSend({ text, audio })` gets the words and every take in the box (`{ key, blob, type, ms }`). The takes are deleted once its promise resolves (the app's upload landed) and stay if it throws. A kept take alone enables Send. A take already written down is marked `heard` and never sent to the transcriber again. Without `keepAudio`, `onSend` is now called with no argument (it was handed the click event).
- **voice-field:** `deviceVoiceStore(name?)`, the field's store in the browser's database, usable at once; `lazyVoiceStore(open)` underneath.

## 0.7.10 (2026-12-06)

Fixes 0.7.9's Row clip regression. Update from 0.7.9 at once if an app scales `.ss-row-lead img`.

- **row:** 0.7.9 removed the lead's `overflow: hidden` (to let the new badge hang over its edge), so a scaled lead picture spilled out of its circle: the family template's `.fy-home-rows .ss-row-lead img { transform: scale(1.5) }` and the Us template's `scale(1.67)`. The avatar or photo now sits in a round inner clip, `.ss-row-lead-clip` (`overflow: hidden`), inside `.ss-row-lead`; the badge is outside it. `.ss-row-lead img` selectors keep working and clip as before 0.7.9. The row demo shows a 1.5x-scaled picture clipped round.
- **row:** the lead badge sits further out (7 px right, 6 px down), and initials drop to 13 px when a badge is present, so the badge no longer covers them.
- **bell:** the count is anchored by its left edge right of the glyph's middle, so 12 and 99+ no longer cover the bell.
- **notice-list:** Show older is drawn only when `onShowOlder` is given.
- **notice-settings:** `installWords` passes the push opt-in's words to the install steps; a cleared time field no longer calls `onChange` with an empty value.

## 0.7.9 (2026-12-06)

The shared notification bell's four parts (the shared notification bell design, approved by Gary Sheng 2026-12-06). Every change is additive: nothing changes for an app until it imports a new part or passes a new prop. The parts take plain props and import no notification package.

- **bell** (new; `@supersuit/components/bell`, `bell/styles.css`): `Bell({ count, href | onOpen, label?, linkAs?, words? })`, a 44 px round button with the number of unread threads. The count uses the app shell's one count rule (`countText`, 99+), is hidden at 0, and is the theme's accent (`accent-ink`), never red. Named "Notifications, {n} unread" or "Notifications".
- **notice-list** (new; `@supersuit/components/notice-list`, `notice-list/styles.css`, with `row` and `empty-state` styles): `NoticeList({ groups: { today, earlier }, onOpen, onMarkAll, onShowOlder?, hasOlder, empty?, selected?, look?, linkAs?, words? })`. Each thread is a `Row` with the person's avatar and the tile's icon on it, the sentence with bold names (its plain text is read; `textOf` is exported), the detail, a "For you" line and the time; unread rows carry the row's dot. Today and Earlier, Mark all read in the first heading while a row is unread, Show older while `hasOlder`, the library's empty state ("Nothing here yet"). It never marks a row read. Inside the app shell on a desktop it takes the row's `pane` look, for the shell's list-detail layout.
- **notice-settings** (new; `@supersuit/components/notice-settings`, `notice-settings/styles.css`, with `app-shell` and `push-opt-in` styles for the install steps): `NoticeSettings({ appName, phone: { state, onTurnOn, onTest, onShowHow?, refused? }, kinds, onKind, quiet: { on, from, to, onToggle, onChange }, words? })`: This phone, What buzzes your phone (Buzz, Bell only, Off, a radiogroup per kind; from 1024 px beside the kind's name), the note, and Quiet hours (Hold buzzes at night, From and To as "HH:MM").
- **push-opt-in** (new; `@supersuit/components/push-opt-in`, `push-opt-in/styles.css`, with `app-shell` styles): `PushOptIn({ state: 'install' | 'ask' | 'denied' | 'on' | 'later', appName, onTurnOn, onNotNow, onShowHow?, words? })`, the prototype's three cards; nothing for `on` and `later`. The install steps open in `ShellSheet` (`PushInstallSheet` is exported too).
- **row:** `titleContent` (the title drawn with markup; `title` stays the name and tooltip), `note` (a small third line, read after the second line), and a `badge` on an avatar or photo lead (a 20 px circle at its bottom right). The lead no longer clips its overflow; a photo lead's image now takes the lead's corners itself, so it looks the same.
- **page-header:** `bell`, a slot drawn first among the screen's buttons; it stays a round 44 px button on a desktop.

## 0.7.8 (2026-12-04)

The floating Back no longer covers the screen (seen on a phone in the Cofounders app 2026-12-04: the bare "‹ People" pill sat on top of the People page's Funnel rows once the page was scrolled down and then up a little).

- **page-header:** the floating Back now sits on a full-width bar pinned to the top (`.ss-ph-floatbar`): the page background at 84%, blurred, safe-area aware, with a 1 px `--border` line under it and a short slide-in (none under reduced motion). The screen scrolls under the bar, never under a bare button. Without `backdrop-filter` or `color-mix` the bar is the solid page background.
- **page-header:** `.ss-ph-float` is now the link inside that bar, drawn like the in-row Back (no fill, no shadow, not `position: fixed`). An app that styled `.ss-ph-float` as the pinned element should style `.ss-ph-floatbar` instead; no template does today.

## 0.7.7 (2026-12-04)

The owners' controls (Gary's ruling for First Years, 2026-12-04: the data is owned by the parents).

- **usage-analytics:** `createUsageControl({ store, settings, authorize, back })`, the form door for an app's admins: `do=pause` and `do=resume` switch recording off and on, and `do=delete` with `confirm=delete` deletes every kept event. Anyone who is not an admin gets 403 and changes nothing. Each switch records who made it and when (`firestoreUsageSettings`, `memoryUsageSettings`; recording starts on).
- **usage-analytics:** `createUsageIngest({ recording })` keeps nothing while recording is off. `UsageStore.clear()` (Firestore and memory) deletes every kept event.
- **usage-analytics/report:** `<UsageControls recording action />`, the controls on the Analytics screen, as plain forms.

## 0.7.6 (2026-12-04)

Most used, and candidates to delete (asked for 2026-12-04).

- **usage-analytics:** `resolveMostUsed`, `setPinned`, `rankTiles`, `mostUsedRow`, `firestoreMostUsedStore` and `memoryMostUsedStore`: each person's Most used row, from their own tile opens over the last 30 days, re-ranked once a week (never live), pinned tiles first in pin order and never moved. `<MostUsedRow>` (in `report`) draws it above the tile grid, which keeps its fixed order.
- **usage-analytics:** the summary's `deleteCandidates` (`staleTiles`): tiles nobody opened in the last 30 days, whatever the window, listed on the Analytics screen as candidates to delete. "Never opened" now shows only for a window other than 30 days. "Each day" says what its numbers are (people, and screens seen).
- **usage-analytics/check:** also refuses a home without `<MostUsedRow>`, so the row is on by default in every app. The one app on the check, continent-template, takes the row in the same sitting.

## 0.7.5 (2026-12-04)

Usage analytics, a new module. Every change is additive: nothing changes for an app until it imports it.

- **usage-analytics** (new; `@supersuit/components/usage-analytics`, `/tracker`, `/report` with `report/styles.css`, `/check`, and the bin `supersuit-usage-analytics-check`): deep, first-party usage analytics for every app on the library, on by default (asked for 2026-12-04: "make sure all continent apps have deep analytics wired up by default"). The tracker records each signed-in member's screen views, time in sight, tile opens, and buttons, forms and searches by name, with the device and the time, and never a field's value. The door (`createUsageIngest`) stamps the member from the app's own session and keeps events in the app's own database (`firestoreUsageStore`), never an outside service. `UsageReport` is the admins' Analytics screen (who used what, when, how often, which tiles are never opened); `UsageNotice` tells members their use is counted. The check refuses an app built without the four parts. README, "Usage analytics".

## 0.7.4 (2026-12-03)

One skeleton rows fix, the same shape as #3. Nothing changes in the API.

- **loading:** on a cold page load the skeleton rows' words show (SupersuitUp/components#5). Skeleton rows drawn as server HTML inside a Suspense or route `loading.tsx` placeholder that React never hydrates never ran their 1 s timer, so "Opening your people." stayed at opacity 0. The no-script rules 0.7.3 added for the page loader now cover any loading words no script has reached, and `styles.css` starts the skeleton's fade, with the shine, after 1 s (`WORDLESS_MAX_MS`, checked by the conformance test); with reduced motion the words show in one step at 1 s, with no fade or shine. Once a script runs, `SkeletonRows` marks the words `data-watch` and decides itself, as before; if the stylesheet already brought them in (a page hydrated after 1 s), they stay in sight instead of blinking out for a fresh second. Checked with JavaScript off in Chromium at 390 and 1440 px: opacity 0 at 0.3 s, 1 at 1.8 s.

## 0.7.3 (2026-12-03)

Two page loader fixes, found moving the templates onto 0.7.x. Nothing changes in the API but one optional prop.

- **loading:** on a cold page load the page loader's words show (SupersuitUp/components#3). The loader arrives as server HTML inside a Suspense or route `loading.tsx` placeholder that React never hydrates, so no script ever marked the drawing painted and the words stayed at opacity 0. The stylesheets now bring in words no script has reached: `page-loader.css`, which paints the drawing, fades them in over 400 ms from the first frame, with the shine; with `styles.css` alone (the drawing stylesheet failed) they fade in after 4 s; with reduced motion they show at once. The timings are `WORDS_FADE_MS` and `ART_WAIT_MS`, checked by the conformance test. Once a script runs it marks the words `data-watch` and decides itself, as before, and it now looks at the drawing on mount before waiting a frame, so a hydrated page never blinks them out. `WaitWords` takes an optional `watched` prop for this.
- **loading:** the letter drawing sits on its floor (SupersuitUp/components#4). Folded, only its middle panel showed, mid-box, 140 px above the words, which was glaring in a wide column at 1440 px. While its bottom fold is shut the letter sits 119 px lower, and it rises as that fold swings down past its hinge, so its lowest edge stays 13 to 16 px above the words through the whole loop, at 390 and 1440, where sheets and ink are 16. Panels, timings and the still picture (the open letter) are unchanged.

## 0.7.2 (2026-12-03)

Found moving the Us template onto 0.7.1 (SupersuitUp/components#2). Nothing else changes.

- **loading:** a busy submit button no longer submits its form twice. While `BusyButton` works (the 400 ms hold included, both `look` values), a tap is cancelled with `preventDefault()`, so `type="submit"` sends the form once.

## 0.7.1 (2026-12-03)

Found moving the Us template's covenant buttons (48 px pills) onto 0.7.0. Nothing changes for an app that does not pass the new prop.

- **loading:** `BusyButton` takes `look="app"`, which wears the app's own button shape from its `className`. The library's size, corner, fill and type rules step aside (`revert-layer`) and `kind` does not apply; the behaviour stays the library's: one tap, the width kept, the working word, `aria-busy`, the status line pairing. Spec: the "Changed 2026-12-03" section of `specs/loading/SPEC.md`.
- **Demo:** the loading demo loads its stylesheet inside the `components` layer, as the package ships it, and shows the app-look state (a 48 px pill, idle and working).

## 0.7.0 (2026-12-03)

The Loading family, from the spec the maintainer approved on 2026-12-03 (`specs/loading/SPEC.md`). Every change is additive: no existing prop changes meaning.

- **loading** (new, `@supersuit/components/loading`, styles in `loading/styles.css` and `loading/page-loader.css`):
  - **Page loader:** the sheets, ink and letter drawings moved from Supertools, with words that appear only with the drawing and a shine across them. They draw in Maison Night too. `labels` overrides the "Try again" and late words.
  - **Skeleton rows:** placeholders at the Row's own sizes (avatar, icon with a time, or no lead), so nothing moves when the rows arrive. Each bar shines in step; reduced motion shows still bars.
  - **Busy button:** keeps its width while it works and takes one tap. It pairs with the empty-state status line, unchanged.
  - **Step progress:** "4 of 12" with one polite screen reader region that speaks at most every 10 seconds.
  - **Slow and offline:** `useLoadWait` works out slow, away, busy, late and offline, and the retries. Busy and offline show no Try again.
  - **Working indicator:** a mark for background jobs, with `WorkingLiveRegion`, one per list. Below 360 px it shows only the mark, which needs the app's header bar to be a size container.
- **What an app must know:** nothing changes until an app imports `loading`. Supertools still draws its own loaders until a template moves onto this version.

## 0.6.1 (2026-12-03)

Found moving the Us template's album upload sheet onto 0.6.0, where the album's own fields pushed the Add button below the fold at 390 px. No prop changes meaning.

- **photo-picker:**
  - The status line, the `sendBlocked` reason and the buttons are one action row that sticks to the foot of the sheet's or dialog's scroll area, at every width, on the part's own background, with a short fade above it and a strip below it that covers the foot padding and the phone's safe area. The status line moves down into the row, under the caption and `fields`.
  - When the photos fill their rows (4 on a phone, 5 in a dialog), Add more is a text button beside the count line instead of a grid row of its own. Same name, same action, at least 44 px tall.
  - A video tile with a poster frame carries a small play mark in its middle, so it reads as a video.
  - The default poster calls `load()` after it removes the video's source and before it frees the blob URL, so Chromium no longer logs `net::ERR_FILE_NOT_FOUND` for every picked video (fixes #1).
- **Demo:** the photo-picker demo opens the shell's sheet in a 390 px phone frame (its dialog from 1024 px) with the Us album's fields, in Maison Dawn and Maison Night, so the sticky action row, the compact Add more and the play mark can be seen.

## 0.6.0 (2026-12-03)

What the Us template's album upload sheet needs to move onto the photo picker with nothing worse for people. Every change is additive: no existing prop changes meaning.

- **photo-picker:**
  - `sendBlocked` holds Send (and Try again) off with the app's reason shown above the buttons, next to Send ("Pick a moment first."). The button is `aria-disabled`, not `disabled`, so it stays in the tab order and is read with the reason.
  - `onChange(files)` hears the picked files, in grid order, on every add (after the limit's trim), remove and Retake, so the app's title and date suggestions stay right. Not on the first draw, and not for a send.
  - A video with no type (an iPhone's `.MOV` often has none) is known by its extension: `accept` matches it by the type the extension names, it never goes to the photo decoder (which called it "could not be read"), it is drawn as a video, and `send` gets it with that type. New exports: `isVideo`, `accepts`, `VIDEO_TYPES`, `PHOTOS_ONLY`.
  - A video tile shows a poster frame and its length ("0:06") when the browser draws one within 1.5 s (`videoPoster`, `videoLength`, `POSTER_TIMEOUT_MS`; an app may pass its own `poster`). Picking never waits for it. Until then, and when the browser cannot (often iOS Safari; an all-black frame counts as none), the tile keeps its icon and name.
  - The caption takes the brand theme's colours. On Maison Night it stayed white, because the voice field follows only its own `vf-theme-night` class; inside the picker it now maps the voice field's variables to the brand roles, and keeps the voice field's own theme when no brand theme is set.
  - The drop area no longer runs out of the dialog with nothing picked: the part holds 196 px (the 180 px area plus its inset) while it shows (found in the new demo at 1440 px).
- **Demos** for tile-grid, photo-picker and empty-state (`npx vite demo/<name>`), every state in Maison Dawn and Maison Night. The photo-picker demo also shows Send held off, a typeless iPhone video, a poster frame with its length (a 16 KB clip made with ffmpeg) and the Night caption with no voice-field theme class.

## 0.5.0 (2026-12-03)

The gaps four template moves (Us, Family, First Years and Continent, 2026-12-03) had to work around, closed so the next app needs no workaround. Every change is additive: no existing prop changes meaning.

- **Every stylesheet is in the cascade layer `components`** (found in all four templates, which put every margin on a wrapper). The build wraps each `styles.css` in `@layer components`, after Tailwind v4's order statement (`@layer theme, base, components, utilities;`), so a utility class passed in `className` now beats the library, whichever stylesheet loads first, and the library still beats Tailwind's preflight and the browser's defaults. An app's own unlayered CSS beats the library too: keep a global reset in `@layer base`. The README says how an app orders the layers. `test/styles-layer.test.ts` and `check-dist` refuse a built rule outside the layer.
- **app-shell and tile-grid:** a More-folder tile marked `new` (the dot) comes out of the folder, onto the home and into the side menu, as one with a filled count does (found in the Us template). An outlined count still leaves it in.
- **app-shell:** `ShellTile.menuIcon`, the side menu's own icon, for a painted grid picture that turns to a smudge at 20 px. The side menu falls back to `icon`; the grid keeps `icon` (found in the Us template; First Years drew its own menu picture in CSS).
- **photo-picker** (found in the First Years and Us templates):
  - `caption={false}` leaves the caption field out, and `voice` is now optional.
  - When `send` throws an `Error` with a message, the status line shows it after the default words ("1 did not send. The rest are in. The album is full."), once per distinct reason, and it is the failed photo's `title`.
  - `accept` (default `image/*`): `image/*,video/*` takes videos, shown by file name and a video icon, read "Video {n}", sent as they are.
  - `capture="environment"` or `"user"` opens the camera first.
  - `fields`: the app's own fields for the batch, under the caption.
- **page-header** (found in the Continent and First Years templates): an action with `href` is a link drawn with `linkAs` (it already was, and now it is in the spec and its test), and `external: true` opens it in a new tab as a plain `<a>` with `rel="noopener noreferrer"`. `quietTitle` keeps the title as the heading for a screen reader and does not draw it under the back row on a phone.

## 0.4.0 (2026-12-02)

The last three components of the component library adoption and desktop superarchitecture (components 5 to 7), built from the specs approved 2026-12-02 with every open-question recommendation taken.

- **tile-grid** (`@supersuit/components/tile-grid`): `TileGrid`. The phone's home: 3 columns (or `size="large"`, 2 columns), a filled count when something waits, an outlined count for a total, "99+" over 99, a dot for something new, two-line names, a pressed square at 97%, the More folder as a dialog of the same grid (a waiting tile moves out of it), six skeleton tiles while loading, the empty state with no tiles, a picture in place of the icon, and `onHold(tile)` after 500 ms or a right-click. Not drawn inside the app shell from 1024 px.
- **photo-picker** (`@supersuit/components/photo-picker`): `PhotoPicker`, `readyPhoto` and `canRead`. Pick up to `max` photos (10 by default; the line says how many were left out), a 4-column grid (5 in a desktop dialog) with a 44 px remove button on each, one voice-field caption, and the app's own `send` for three photos at once with a progress strip on each. Only failed photos are sent again, with the same key. Unreadable photos and dropped files that are not photos are left out and counted. `max={1}` is one preview with Retake. Keeping photos on the phone until they send is not in version 1.
- **empty-state** (`@supersuit/components/empty-state`): `EmptyState` (compact, full, no results, desktop pane; one button at most) and `StatusLine` (idle keeps 44 px, working, done hides after 4 s, failed with `role="alert"`, the `destructive` colour, an icon and a 44 px Try again; no connection is its own failure).
- **app-shell:** the side menu and the tile grid now share one module for tiles (`ShellTile`, `tileMark`, `tileLabel`, `sortTiles`, `countText`), so a count over 99 reads "99+" in the side menu too, and a tile marked `new` with no number shows a dot there, read "{Name}, new". `ShellTile` gains `picture` and `new`.

## 0.3.2 (2026-12-02)

- **app-shell:** the empty detail pane says "an" before a vowel sound ("Pick an FYI", "Pick an expense"); an acronym is read letter by letter. A long tile name in the side menu wraps onto a second line instead of being cut off ("Supersession exampl..."). Both found by the Cofounders screen check.

## 0.3.1 (2026-12-02)

- **app-shell:** first load no longer focuses the open item's heading. Under React's strict mode (on in `next dev`) the mount effect ran twice and its first-run flag let the second run move focus, which drew a ring round the title. The shell now moves focus only when the open item changes. A heading the shell focuses for a screen reader draws no ring.

## 0.3.0 (2026-12-02)

The first four components of the component library adoption and desktop superarchitecture, built from the specs approved 2026-12-02 with every open-question recommendation taken.

- **row** (`@supersuit/components/row`): `Row`, `RowList` and `Fold`. One target per row (a link, else a button), an optional `action` beside it, pressed (dropped by a drag past 10 px), selected (`aria-current="page"`), unread, two title lines on a phone and one from 1024 px, and a fold with `aria-expanded` and `aria-controls`.
- **choice-chips** (`@supersuit/components/choice-chips`): `ChoiceChips` in two modes. Pick several: `aria-pressed` toggle chips with a tick. Pick one: a segmented `radiogroup` with roving focus and arrow keys that skip disabled options, a second tap that clears only an optional question, and a measured switch to wrapping chips when the track does not fit. Every chip at least 44 px tall.
- **page-header** (`@supersuit/components/page-header`): `PageHeader`. The phone back row with the title under it, a floating Back driven by `@supersuit/home-screen-app`'s `backReveal` (passed in), a More menu with Suggest a change and My suggestions at the bottom, and inside the app shell from 1024 px a 72 px title row with no Back, a detail-pane `h2`, a round icon action in the narrow list pane so its title keeps its room, and a "‹ Parent" crumb on a deeper screen. Also `ShellContext`, `useDesktop` and `DESKTOP_QUERY`.
- **app-shell** (`@supersuit/components/app-shell`): `AppShell`, `ShellSheet` and `HomeColumns`. A 30rem phone column below 1024 px; from 1024 px a 240 px side menu drawn from the tile list (filled and outlined counts, off tiles left out, the More folder only while it waits) and a single 52rem page or a 360 px list beside its open item. A sheet becomes a centred 560 px dialog that traps focus. The skip link comes first; opening an item moves focus to its heading.

## 0.2.0 (2026-12-01)

Brand themes, one sound engine, a measured depth check and the `@supersuit` registry. Approved in the component library on shadcn superarchitecture (2026-12-01). The first version on npm; 0.1.0 was never published.

### theme (`@supersuit/components/theme`) and `supersuit-theme`

- The `brand-theme/v1` format, with its spec in `specs/brand-theme/v1/SPEC.md`. The spec ships in the package and has no public URL yet.
- `validateTheme(record)` names each field that is wrong. `compileTheme(record, options)` writes the CSS variables, the eleven depth utilities, a shadcn `registry:theme` item and the sound recipe. `--flat` is round 1, with every depth setting at zero.
- `supersuit-theme build <record> [--out] [--flat] [--only depth] [--scope] [--map] [--check] [--json]`. Exit 0 done, 1 refused or not current, 2 usage.
- Maison Dawn, Maison Night and the invented Garden theme.

### sound (`@supersuit/components/sound`)

- One engine for every app: sounds made in code, no audio files. Five moment sounds on by default, four press sounds off until "All interface sounds", and a separate haptics switch.

### check/depth (`@supersuit/components/check/depth`)

- `partsPage`, `measureParts` and `checkDepth`: the depth check from the pixels of a screenshot at phone size. It needs no PNG decoder and no browser.
- `@supersuit/components/check/depth/playwright`: `shootParts`, `depthCompare` (the crop picture), `decodePng`, `encodePng` and the bar math. It needs `pngjs`, now an optional peer dependency.
- The default bar is measured: round 1 fails and round 3 passes on all three themes, in Chromium and WebKit.

### The registry (`npm run registry`)

- `registry.json` and `public/r/{style,depth,theme-maison-dawn,theme-maison-night,theme-garden,sounds}.json` in shadcn's registry-item shape, built locally. `https://components.supersuit.co` serves them only after its first deploy.
- `style`: the 22 owned parts on Base UI. shadcn's site-only `IconPlaceholder` is replaced by the lucide-react icon it names, so the parts compile in any app.

### Build

- `scripts/check-dist.mjs` refuses a missing subpath, and a subpath that reaches a package that is not a dependency or a peer.
- `npm run check:consumer` also imports `theme`, `sound` and `check/depth` from the packed tarball, and runs `supersuit-theme --help`.

## 0.1.0 (2026-11-30)

First release of the Supersuit component library. One folder per component: its approved spec and mockup in `specs/<name>/`, the React implementation in `src/<name>/`, a conformance test in `test/<name>/`. Each component is its own subpath export, so an app imports only the one it uses. The root names the components and imports none.

### voice-field (`@supersuit/components/voice-field`)

Extracted from the golden VoiceField and Recorder in Supertools (helm-template, `helm2/src/golden/voice-field` and `helm2/src/golden/recorder`). Built first as `@supersuit/voice-field`, never published under that name, and folded into this library the same day (Gary, 2026-11-30: "why not create a single components package").

- `VoiceField`: one box with the words, the mic and Send inside it. The time, the wait and kept recordings are drawn inside the box, as approved on 2026-11-30 (`specs/voice-field/`).
- `Recorder`: the mic on its own. Tap to start and stop, or hold and let go, decided by how long the take has run. `aria-pressed` while recording.
- Cut loose from Supertools: the app passes `transcribe`, a `store`, a `toast` function and any `words`. With no `transcribe`, every take is kept on the device with play and remove.
- Two themes from the Maison tokens, `vf-theme-dawn` and `vf-theme-night`, styled through `--vf-*` variables, in `@supersuit/components/voice-field/styles.css`.
- `BoxTrace`, `SavedTake`, `VoiceToasts`, `memoryStore` and the pure rules (`releaseIsTap`, `silenceWatch`, `micError`, `clock`).
