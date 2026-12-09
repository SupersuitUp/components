// Every sentence the field and its mic say to a person, in one replaceable object. An app passes
// `words={{ ... }}` with only the lines it wants to change; the rest stay as written here.
//
// Each entry is a function, read at the moment it is said, never once at import. Supertools names
// the computer it is served from ("your Mac", "your PC"), and that name is known only after the
// phone has heard from it, so a sentence built at import would say the wrong one.

export interface VoiceFieldWords {
  /** The mic's name inside a field, for a screen reader. */
  say(label: string): string
  /** A mic on its own. */
  micLabel(): string
  /** A note the app was closed on, put back on open (also the toast for a kept recording found again). */
  restored(): string
  /** A recording that could not be sent, kept on this device. */
  kept(): string
  /** The transcriber answered, but refused this recording. */
  refused(why: string): string
  /** The transcriber heard nothing it could write down. */
  noWords(): string
  tooShort(): string
  noSpeech(): string
  micBlocked(): string
  micMissing(): string
  micBusy(): string
  micFailed(): string
  cancelled(): string
  /** The mic's name while recording. `tapped` is true when a tap started it (a tap stops it), false when held. */
  recordingAria(clock: string, tapped: boolean): string
  opening(): string
  /** Said while a recording is being turned into words: the status in the box and the mic's name. */
  writingDown(): string
  tapToStop(): string
  letGoToStop(): string
  /** Under a kept recording that will be sent again. */
  waitingOnline(): string
  play(): string
  pause(): string
  remove(): string
  /** Saves the kept recording to the device, so a take a send keeps refusing is never lost. Optional for older word sets. */
  download?(): string
  send(): string
  /** The check under the words that sends the recording with them (attachRecording: 'ask'). */
  attach(): string
}

export const defaultWords: VoiceFieldWords = {
  say: (label) => `Say it: ${label}`,
  micLabel: () => 'Say it',
  restored: () => 'Restored your unsent note',
  kept: () => "Saved on this phone. It will send when you're back online",
  refused: (why) => `The recording wasn't taken (${why}). It's kept on this phone`,
  noWords: () => "Couldn't transcribe, your recording is kept",
  tooShort: () => 'Too short to keep. Tap the mic once to start, and again to stop.',
  noSpeech: () => 'No speech heard yet. Is the microphone covered or muted?',
  micBlocked: () => 'Microphone blocked: Settings > Safari > Microphone',
  micMissing: () => 'No microphone found on this phone',
  micBusy: () => 'The microphone is busy in another app. Close it and try again',
  micFailed: () => "The microphone didn't start. Try again",
  cancelled: () => 'Recording stopped. Nothing was kept.',
  recordingAria: (clock, tapped) => `Recording, ${clock}. ${tapped ? 'Tap' : 'Let go'} to stop`,
  opening: () => 'Opening the microphone',
  writingDown: () => 'Writing down what you said',
  tapToStop: () => 'Tap to stop',
  letGoToStop: () => 'Let go to stop',
  waitingOnline: () => "Will send when you're back online",
  play: () => 'Play recording',
  pause: () => 'Pause recording',
  remove: () => 'Remove recording',
  download: () => 'Save recording to this device',
  send: () => 'Send',
  attach: () => 'Send the recording too',
}

/** The app's lines over the defaults. */
export const wordsWith = (over?: Partial<VoiceFieldWords>): VoiceFieldWords => (over ? { ...defaultWords, ...over } : defaultWords)
