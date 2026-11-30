# Changelog

## 0.1.0 (2026-11-30)

First release, extracted from the golden VoiceField and Recorder in Supertools (helm-template, `helm2/src/golden/voice-field` and `helm2/src/golden/recorder`).

- `VoiceField`: one box with the words, the mic and Send inside it. The time, the wait and kept recordings are drawn inside the box, as approved on 2026-11-30 (`docs/spec/`).
- `Recorder`: the mic on its own. Tap to start and stop, or hold and let go, decided by how long the take has run. `aria-pressed` while recording.
- Cut loose from Supertools: the app passes `transcribe`, a `store`, a `toast` function and any `words`. With no `transcribe`, every take is kept on the device with play and remove.
- Two themes from the Maison tokens, `vf-theme-dawn` and `vf-theme-night`, styled through `--vf-*` variables.
- `BoxTrace`, `SavedTake`, `VoiceToasts`, `memoryStore` and the pure rules (`releaseIsTap`, `silenceWatch`, `micError`, `clock`).
