// @supersuit/components/sound: the interface sounds and haptics, one engine for every app. No React, so raw
// JavaScript imports it too.
//   import { sound } from '@supersuit/components/sound'
//   sound.install(document, { recipe: theme.sounds })   // the listener, the unlock, the tap haptic
//   sound.play('success'); sound.haptic('success')
export { makeSound, SOUND_NAMES, MOMENT_SOUNDS, PRESS_SOUNDS, MAISON_SOUNDS, GARDEN_SOUNDS } from './synth.js'
export type { SoundName, SoundRecipe, Samples } from './synth.js'
export { makeSoundEngine, PRIMARY, PATTERNS, TICKS, TICK_GAP_MS, SETTING_DEFAULTS, settingKey } from './engine.js'
export type { SoundEnv, SoundSetting, SoundEngine, InstallOptions } from './engine.js'
import { makeSoundEngine } from './engine.js'

/** The page's one engine. */
export const sound = makeSoundEngine()
