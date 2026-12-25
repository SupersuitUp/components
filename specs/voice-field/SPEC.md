# Voice field: the spec

One text box that can also be spoken. The words, the microphone and Send sit inside one box. Every recording stays on the device until it is safely turned into words.

- **Approved:** by Gary, 2026-11-30 (states 1 to 5). States 6 to 8, "Send the recording too", approved by Gary, 2026-12-08.
- **Mockup:** [approved-2026-11-30.png](approved-2026-11-30.png), from [its HTML source](approved-2026-11-30.html). It shows the five states in the Dawn theme and the night theme. States 6 to 8 are in [approved-2026-12-08.png](approved-2026-12-08.png), from [its HTML source](approved-2026-12-08.html).
- **React implementation:** [`src/voice-field/`](../../src/voice-field/), imported as `@supersuit/components/voice-field`.
- **Conformance test:** [`test/voice-field/conformance.test.tsx`](../../test/voice-field/conformance.test.tsx). It renders every state below in both themes.

Any stack can build this component. Follow this page and the mockup. Where the two disagree, the mockup wins, and this page is fixed. One exception, from the 0.7.20 review (2026-12-08): the kept recording's strip and the check start where the words start, as the Sizes table says, though the 2026-12-08 mockup draws them 8 px left of the words.

## States

| # | State | What the box shows |
| --- | --- | --- |
| 1 | Empty | A quiet mic waits inside the box, at the right. The placeholder shows. |
| 2 | Recording | The mic turns red with a stop square. A ring around it grows with the voice. A red dot and the time (`0:08`) show in the box. The box edge turns a soft red. |
| 3 | Turning speech into words | The box is read-only. It says "Writing down what you said" and shows a thin progress line at its foot. Send waits. |
| 4 | Words filled in | The heard words are added after what was typed. Send sits inside the box, beside the mic. |
| 5 | Saved, not sent yet | A kept recording sits in the box: play, its waveform, its length and remove, over "Will send when you're back online". The empty text area shrinks under it. While "Send the recording too" shows, that note takes its own row under the mic and Send, so it never squeezes beside the check (components#7). |
| 6 | Recorded, recording attached | With `attachRecording: 'ask'`: the kept take (play, waveform, length, remove) sits above the words. Under the words, at the left of the foot row, a ticked "Send the recording too" check. The mic and Send stay at the right. Send posts the words and the recording together. |
| 7 | Recorded, words only | The person unticked the check. The take stays in the box, faded to 45% opacity, and can be ticked back. Send posts just the words. |
| 8 | Typed, no recording | Nothing was recorded, so there is no take and no check. The box is state 4. |

## Sizes

| Part | Size |
| --- | --- |
| Box corner radius | 18 px |
| Box padding | 4 px 4 px 4 px 16 px on one line; 12 px 16 px multiline, so the strip, the words, the check and Send share one 16 px inset on both sides, and Send sits as far up from the bottom as the strip sits down from the top |
| Text | 17 px on a 24 px line. Status text 14 px. The time 15 px, semibold, tabular figures. |
| Text area | At least 44 px tall (48 px multiline, 24 px under a kept recording). Grows to 164 px, or 308 px when `rows` is set, then scrolls. |
| Mic inside the box | 44 px circle, no fill until it records |
| Mic on its own | 48 px (small), 80 px (large) |
| Stop square | 14 px (inline), 16 px (small), 28 px (large), corner radius 3 px |
| Send | 44 px |
| Recording dot | 8 px |
| Progress line | 3 px, 16 px in from each side, 7 px from the foot |
| Kept recording strip | starts where the words start (the box's 16 px inset) and ends where Send ends (the box's 16 px inset on the right); radius 14 px; 8 px padding on the left, top and bottom (4 px on the right, where remove's 44 px target has its own room), so the 44 px play button sits 8 px in, and remove's drawn cross ends 8 px in from the strip's right end, mirroring play; the words' ink starts 16 px under the strip; its fill is the text colour at 9% over the field, so it stands out from a cream field with a pale line |
| Kept recording waveform | the posted bubble's bars: 28 px tall, bars of 3 px, 3 px apart, never stretched, and never shorter than 9 px (about 0.3 of the tallest, as in the mockups), so a quiet stretch is a short bar, not a dot. It fills the row between play and the length: as many bars as fit (32 until the row is measured), centred so the room left over is split on both sides, each the tallest of the take's peaks in its stretch of the take (read at 256 points, then resampled to the row). The length in 15 px type right after them |
| "Send the recording too" check | A 44 px tall target. The chip inside it is 32 px tall, radius 16 px, 14 px text; the box in it is 18 px, radius 5 px, filled with what you press when ticked |
| An unticked take | opacity 0.45 |
| The attach check where the row is narrow | its words never wrap, and its chip starts where the words start. Where the check, the mic and Send do not fit one row (box under 290 px inside; Send sits against the mic's target, so a 294 px box keeps one row), the check takes its own row and the mic and Send sit on the right of the row under it. The words always keep the full width |

Every tap target is at least 44 px.

## Behaviour

- **Tap to start, tap again to stop. Or hold, and let go to stop.** A release before the take has run 350 ms was a tap, and the take keeps going. Time it from when the take started, never from the press: a phone opens its microphone slowly.
- **A cancelled touch never stops a take.** The take keeps going until the next tap.
- **Ask for the microphone inside the press**, before anything is awaited, so iPhone Safari counts the press as the gesture.
- **The mic is `aria-pressed` while it records.** Its name is "Say it: {label}", and while recording, "Recording, 0:08. Tap to stop" (or "Let go to stop").
- **A take shorter than 600 ms is thrown away.** A take stops itself at ten minutes. If nothing above silence is heard for 3 seconds, the person is told.
- **Nothing said is lost.** Every second of a take is written to the device as it is recorded. A take is deleted only after the transcriber answered with its words. A refused or unreachable take is kept and sent again on the next open, when the network comes back, and every 15 seconds.
- **No transcriber:** every take is kept in the box with play and remove.
- **Keep the recording (`keepAudio`, added 2026-12-07; off by default).** A take that became words stays on the device, in the box with play and remove, and Send hands the app the words and every take in the box (audio, type, length). Each take is deleted only after the app confirms its upload; a send that fails keeps them. A kept take alone can be sent with no words. A take already written down is never sent to the transcriber again.
- **Send the recording too (`attachRecording: 'ask'`, added 2026-12-08; off by default).** The field keeps each take as `keepAudio` does, and draws a "Send the recording too" check under the words while a take is in the box. The check starts ticked (`attachDefault`, default true). Ticked, Send hands the app the words and every take, exactly as `keepAudio`. Unticked, the takes stay in the box faded and Send hands the app the words with no audio; once that send lands, the takes are deleted from the device, as a take that became words is without `keepAudio`. A send that fails keeps them. Remove (the ✕) deletes one take and leaves the words. A reply that was only typed has no take, so it has no check. After a send that lands, the check goes back to its default. `keepAudio` still works on its own: it always attaches, with no check.
- **Hands-free takes on a held microphone (`openMic`, `heldMicTake`, added 2026-12-08).** A screen that records one take after another with no press for each (a live witnessing session: one take for each moment on screen, cut when the person moves on) opens the microphone once, inside the press that starts it, with `openMic()`. It records each take on that stream with `heldMicTake(stream)`, which is a `startTake` like the field's own. Each take is written to the device every second, like any other take, and `onChunk` hands each second to the screen as well. Stopping or cancelling a take never closes the microphone; the screen closes the stream when it is done. Conformance: [`src/voice-field/held-mic.test.ts`](../../src/voice-field/held-mic.test.ts).
- **The box is held while words are written down.** Typing waits until the words arrive.
- **Typed words are saved as they are typed** (250 ms after the last key) and put back on the next open, with "Restored your unsent note". The words a screen opens with are not a draft. A clear deletes the draft at once.
- **An unsent note belongs to the member who made it (`member`, added 2026-12-08).** One device can be signed into by more than one person. With `member` named, the draft and the kept takes are kept for that member alone, and another member opening the same field sees an empty box. A draft or take kept with no member named is shown to nobody and deleted, because nobody can prove whose it is. At sign-out the app calls `forgetMemberDrafts(store, member)`, which deletes that member's drafts, takes and their audio and leaves everyone else's.

## Words

Each sentence can be replaced by the app. These are the defaults.

| When | Words |
| --- | --- |
| The mic's name | Say it: {label} |
| A note put back on open | Restored your unsent note |
| A take kept on the device | Saved on this phone. It will send when you're back online |
| The transcriber refused | The recording wasn't taken ({why}). It's kept on this phone |
| No words heard | Couldn't transcribe, your recording is kept |
| Too short | Too short to keep. Tap the mic once to start, and again to stop. |
| Silence | No speech heard yet. Is the microphone covered or muted? |
| Mic blocked | Microphone blocked: Settings > Safari > Microphone |
| No mic | No microphone found on this phone |
| Mic busy | The microphone is busy in another app. Close it and try again |
| Mic failed | The microphone didn't start. Try again |
| Cancelled | Recording stopped. Nothing was kept. |
| Opening | Opening the microphone |
| Writing down | Writing down what you said |
| Under a kept take | Will send when you're back online |
| The attach check | Send the recording too |
| Buttons | Play recording, Pause recording, Remove recording, Send |

## Maison tokens

Two themes. The recording red and the answering teal are the same in both.

| Token | Dawn (member screens) | Night (artifacts pages) |
| --- | --- | --- |
| Ground | `#F3E5D5` | `#17171A` |
| Card | `#FAF7F2` | mist `#D8D1C4` 4% into night |
| Field | `#FFFFFF` | mist 6% into night |
| Text | ink `#2A231B` | marble `#F4F1EC` |
| Mute | `#665B4D` | mist 62% into night |
| Placeholder | `#A39C93` | mist 46% into night |
| Line | `#D9CDBB` | mist 12% into night |
| Border | `#C5B399` | mist 28% into night |
| Focus | slate `#2B3B50` | bronze `#A8834F` |
| What you press | navy `#22324A` | bronze `#A8834F` |
| On what you press | paper `#F3EDE3` | night `#17171A` |
| Recording | `#DE6152` | `#DE6152` |
| Recording text | `#9F4B3F` | `#E38877` |
| Answering | `#58E1D1` | `#58E1D1` |
| Font | DM Sans | DM Sans |

The React implementation draws all of these from `--vf-*` variables, listed in the README.

## Changed 2026-12-25

Status of this section: proposed 2026-12-25, waiting for the maintainer's yes. The text above stands.

- **Room for an app's own button.** `tools` draws one or more 44 px icon buttons inside the box, beside the mic. A reply
  that can carry a picture had that button loose under the box. While "Send the recording too" shows, the buttons and the
  mic take the row under it.
- Test: `src/voice-field/voice-field.test.tsx`, "tools".
