// @supersuit/components: the Supersuit component library. Each component is its own subpath, so an app
// that imports one gets only that one:
//   import { VoiceField } from '@supersuit/components/voice-field'
//   import '@supersuit/components/voice-field/styles.css'
// The root imports no component on purpose. It names the components this version ships.
export const components = ['app-shell', 'appearance', 'backdrop', 'bell', 'button', 'card', 'choice-chips', 'disclosure', 'empty-state', 'face', 'home-header', 'loading', 'notice-list', 'notice-settings', 'page-header', 'photo-picker', 'prints', 'push-opt-in', 'reactions', 'row', 'switch-row', 'tile-grid', 'voice-field'] as const
export type ComponentName = (typeof components)[number]
// The modules: shared behaviour with no part of its own (no spec, no mockup), each its own subpath too.
//   import { sound } from '@supersuit/components/sound'
//   import { compileTheme } from '@supersuit/components/theme'
//   import { checkDepth } from '@supersuit/components/check/depth'
export const modules = ['sound', 'theme', 'check/depth', 'usage-analytics', 'usage-analytics/tracker', 'usage-analytics/report', 'usage-analytics/check'] as const
export type ModuleName = (typeof modules)[number]
