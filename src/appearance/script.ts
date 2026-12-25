// Server safe on purpose (no 'use client'): a layout renders this script's text into <head>, before the first paint.
export type Appearance = 'system' | 'light' | 'dark'

/** Where this device keeps the choice. Absent means System. */
export const APPEARANCE_KEY = 'app.appearance'

/** For `<script dangerouslySetInnerHTML={{ __html: APPEARANCE_SCRIPT }} />` in <head>, with `suppressHydrationWarning` on
 *  <html>, which it marks. A fixed string: nothing a person typed is ever part of it. */
export const APPEARANCE_SCRIPT = `(function(){var c;try{c=localStorage.getItem('${APPEARANCE_KEY}')}catch(_){}var d=c==='dark'||(c!=='light'&&window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.dataset.appearance=d?'dark':'light'})()`
