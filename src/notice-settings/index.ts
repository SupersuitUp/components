// @supersuit/components/notice-settings: each person's notification settings. The install steps open in the app
// shell's sheet, so import both stylesheets:
//   import '@supersuit/components/app-shell/styles.css'
//   import '@supersuit/components/push-opt-in/styles.css'
//   import '@supersuit/components/notice-settings/styles.css'
export {
  NoticeSettings, defaultNoticeSettingsWords,
  type NoticeSettingsProps, type NoticeKindSetting, type NoticeChannel, type NoticeSettingsWords,
} from './notice-settings.js'
export type { PushState } from '../push-opt-in/push-opt-in.js'
