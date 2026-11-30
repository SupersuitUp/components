// @supersuit/components: the Supersuit component library. Each component is its own subpath, so an app
// that imports one gets only that one:
//   import { VoiceField } from '@supersuit/components/voice-field'
//   import '@supersuit/components/voice-field/styles.css'
// The root imports no component on purpose. It names the components this version ships.
export const components = ['voice-field'] as const
export type ComponentName = (typeof components)[number]
