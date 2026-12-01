#!/usr/bin/env bash
# Prove the package installs and works as the README says, from OUTSIDE its source: pack it, install the
# tarball in an empty folder under .tmp/ with React, import @supersuit/components/voice-field, render a
# field on the server, resolve the stylesheet the README tells people to import, and check the root entry
# names the components without loading any of them.
#   bash scripts/smoke-install.sh          # removes its folder after
#   KEEP=1 bash scripts/smoke-install.sh   # leaves it in .tmp/ to look at
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
mkdir -p "$ROOT/.tmp"
T="$(mktemp -d "$ROOT/.tmp/smoke.XXXXXX")"
[ -n "${KEEP:-}" ] || trap 'rm -rf "$T"' EXIT
(cd "$ROOT" && npm pack --pack-destination "$T" >/dev/null 2>&1)
cd "$T"
npm init -y >/dev/null 2>&1
npm i ./supersuit-components-*.tgz react@19 react-dom@19 >/dev/null 2>&1
cat > smoke.mjs <<'JS'
import { renderToString } from 'react-dom/server'
import { createElement as h } from 'react'
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import * as vf from '@supersuit/components/voice-field'
import { components } from '@supersuit/components'
const html = renderToString(h('div', { className: 'vf-theme-night' }, h(vf.VoiceField, { store: vf.memoryStore(), id: 'n', label: 'Note', value: '', onChange() {}, multiline: true, onSend() {} })))
const ok = html.includes('data-voice-field') && html.includes('aria-pressed="false"') && html.includes('aria-label="Send"') && html.includes('aria-label="Say it: Note"')
const req = createRequire(import.meta.url)
const css = req.resolve('@supersuit/components/voice-field/styles.css')
const root = readFileSync(new URL(import.meta.resolve('@supersuit/components')), 'utf8').replace(/^\s*\/\/.*$/gm, '')
const lean = !/\bfrom\s+['"]|\bimport\s*\(/.test(root)
const listed = components.includes('voice-field')
console.log(`voice-field: ${Object.keys(vf).length} exports; render ${ok ? 'ok' : 'BAD'}; styles.css ${existsSync(css) ? 'ok' : 'BAD'}; root ${lean && listed ? 'lists components, loads none' : 'BAD'}`)
if (!ok || !existsSync(css) || !lean || !listed) process.exit(1)

// 0.2.0's subpaths: each imports with no extra install (./check/depth/playwright needs the optional pngjs).
const theme = await import('@supersuit/components/theme')
const snd = await import('@supersuit/components/sound')
const depth = await import('@supersuit/components/check/depth')
const sub = typeof theme.compileTheme === 'function' && theme.validateTheme({}).length > 0
  && typeof snd.sound.install === 'function' && snd.SOUND_NAMES.includes('success')
  && typeof depth.checkDepth === 'function' && typeof depth.measureParts === 'function'
console.log(`theme, sound, check/depth: ${sub ? 'ok' : 'BAD'}`)
if (!sub) process.exit(1)
JS
node smoke.mjs
# The bin, as its help says, and the spec file the help names.
SPEC="$(npx --no-install supersuit-theme --help | sed -n 's/^The spec: \([^ ]*\).*/\1/p')"
[ -f "$SPEC" ] || { echo "supersuit-theme --help names no spec file that exists: '$SPEC'"; exit 1; }
echo "supersuit-theme: help ok; spec at $SPEC"
echo "installed in $T"
