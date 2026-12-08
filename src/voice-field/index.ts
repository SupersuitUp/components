// @supersuit/components/voice-field: one text box that can also be spoken. Import the styles once:
//   import '@supersuit/components/voice-field/styles.css'
export { VoiceField, DRAFT_MS, RETRY_MS, type VoiceFieldProps, type VoiceSend, type SentAudio, type Transcribe, type Reach } from './voice-field.js'
export {
  Recorder, defaultStartTake, pressVoice, VOICE_KEY_EVENT,
  type RecorderProps, type Recorded, type LiveTake, type StartTake, type MicState, type MicSize, type MicLook, type MicClassNames, type MicReport,
} from './recorder.js'
export { SavedTake } from './saved-take.js'
export { openMic, heldMicTake, MIC_CONSTRAINTS, type HeldMicOptions } from './held-mic.js'
export { deviceVoiceStore, lazyVoiceStore } from './device-store.js'
export { BoxTrace, cometLayers, lapMs, roundedRectPerimeter, TAIL_STEPS, type TraceTone } from './box-trace.js'
export { VoiceToasts, voiceToast, clearVoiceToasts, type ToastFn, type VoiceToast, type ToastTone } from './toast.js'
export { defaultWords, wordsWith, type VoiceFieldWords } from './words.js'
export {
  memoryStore, fieldDraftKey, fieldTakesKey, clearFieldDraft, keepFieldTake, forgetFieldTake, keptTakes, takeBlob, newTakeKey,
  memberFieldId, forgetMemberDrafts,
  type VoiceStore, type Shelf, type KeptTake,
} from './store.js'
export { TAP_MS, MIN_MS, MAX_SEC, SILENCE, NO_SPEECH_MS, clock, releaseIsTap, silenceWatch, micError, barsFromSamples, resampleBars, PEAK_READINGS } from './rules.js'
