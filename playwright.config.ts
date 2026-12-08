import { defineConfig } from '@playwright/test'
import { DEPTH_DEVICE } from './src/check/depth/shoot.ts'

// The browser checks: the depth check (test/depth) and the voice field's layout (test/voice-field/*.spec.ts).
// 390 x 844, device scale 3, touch on, in Chromium and WebKit (Playwright 1.63); a layout spec sets its own widths.
export default defineConfig({
  testDir: 'test',
  testMatch: '**/*.spec.ts',
  outputDir: '.tmp/playwright',
  reporter: [['list']],
  projects: [
    { name: 'chromium', use: { browserName: 'chromium', ...DEPTH_DEVICE } },
    { name: 'webkit', use: { browserName: 'webkit', ...DEPTH_DEVICE } },
  ],
})
