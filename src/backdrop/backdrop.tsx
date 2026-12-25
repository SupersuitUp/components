// The light behind a whole app. Put it once, first in <body>, in the app's root layout. It is drawn by the server and by
// CSS alone, so it costs a page no script. Its colours are the theme's own (--light-1 to --light-3, from appTheme), so it
// turns with day and night.
export function Backdrop() {
  return <div className="ss-backdrop" aria-hidden="true"><i /><i /></div>
}
