# Changelog

## 0.1.0 (2026-11-30)

First release of the Supersuit component library. One folder per component: its approved spec and mockup in `specs/<name>/`, the React implementation in `src/<name>/`, a conformance test in `test/<name>/`. Each component is its own subpath export, so an app imports only the one it uses. The root names the components and imports none.

### voice-field (`@supersuit/components/voice-field`)

Extracted from the golden VoiceField and Recorder in Supertools (helm-template, `helm2/src/golden/voice-field` and `helm2/src/golden/recorder`). Built first as `@supersuit/voice-field`, never published under that name, and folded into this library the same day (Gary, 2026-11-30: "why not create a single components package").

- `VoiceField`: one box with the words, the mic and Send inside it. The time, the wait and kept recordings are drawn inside the box, as approved on 2026-11-30 (`specs/voice-field/`).
- `Recorder`: the mic on its own. Tap to start and stop, or hold and let go, decided by how long the take has run. `aria-pressed` while recording.
- Cut loose from Supertools: the app passes `transcribe`, a `store`, a `toast` function and any `words`. With no `transcribe`, every take is kept on the device with play and remove.
- Two themes from the Maison tokens, `vf-theme-dawn` and `vf-theme-night`, styled through `--vf-*` variables, in `@supersuit/components/voice-field/styles.css`.
- `BoxTrace`, `SavedTake`, `VoiceToasts`, `memoryStore` and the pure rules (`releaseIsTap`, `silenceWatch`, `micError`, `clock`).
