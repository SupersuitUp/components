#!/usr/bin/env bash
# Break each invariant on purpose and show that a test goes red. Restores src/ after every mutation.
#   bash scripts/mutate.sh
set -u
cd "$(dirname "$0")/.."
BK=$(mktemp -d)
cp -R src "$BK/"
restore() { rm -rf src; cp -R "$BK/src" src; }
trap restore EXIT
try() {
  local name="$1" file="$2" from="$3" to="$4"
  restore
  if ! grep -qF -- "$from" "src/voice-field/$file"; then echo "MUTATION NOT APPLIED: $name"; return; fi
  FROM="$from" TO="$to" perl -0pi -e 's/\Q$ENV{FROM}\E/$ENV{TO}/' "src/voice-field/$file"
  if npx vitest run >/dev/null 2>&1; then echo "SURVIVED: $name"; else echo "caught: $name"; fi
}
try "blob deleted before the transcriber answers" voice-field.tsx "    const run = cb.current.transcribe" "    const run = cb.current.transcribe; void store.del('blobs', r.key)"
try "tap timed from the press" rules.ts "startedAt == null || now - startedAt < TAP_MS" "startedAt != null && now - startedAt < TAP_MS"
try "box not held while writing down" voice-field.tsx "const typed = (v: string) => { if (!held) onChange(v) }" "const typed = (v: string) => { onChange(v) }"
try "a clear waits for the debounce" voice-field.tsx "if (touched.current && !value.trim()) write()" "if (false) write()"
try "no aria-pressed" recorder.tsx " aria-pressed={recording}" ""
try "an untouched box writes a draft" voice-field.tsx "    if (!touched.current) return" ""
try "no transcriber drops the take" voice-field.tsx "    if (!run) { keep(r, fromKept, null); return false }" "    if (!run) return false"
try "a refused take is deleted" voice-field.tsx "if ('refused' in h) { keep(r, fromKept, cb.current.words.refused(h.refused)); return false }" "if ('refused' in h) { void store.del('blobs', r.key); return false }"
try "a cancelled touch stops the take" recorder.tsx "    pressing.current = false
    tapMode.current = true
  }" "    pressing.current = false
    void stop()
  }"
