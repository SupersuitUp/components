// installSounds: the Supersuit interface sounds and haptics on this page, from @supersuit/components.
// The engine lives in the package, so every app plays the same sounds and gets its fixes on an update;
// this file only installs it. Call it once, in the browser, after the page loads:
//
//   import { installSounds } from '@/lib/install-sounds'
//   const remove = installSounds()                        // Maison's sounds
//   const remove = installSounds({ recipe: theme.sounds }) // a brand's own, from its compiled theme
//
// Five moment sounds are on and four press sounds are off until the person turns on "All interface sounds".
import { sound, type InstallOptions } from '@supersuit/components/sound'

export function installSounds(options: InstallOptions = {}): () => void {
  if (typeof document === 'undefined') return () => {}
  return sound.install(document, options)
}

export { sound }
