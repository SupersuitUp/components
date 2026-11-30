#!/usr/bin/env bash
# Prove the package installs and works as the README says, from OUTSIDE this repo: pack it, install the
# tarball in an empty folder with React, import every export, render a field on the server, and resolve
# the stylesheet the README tells people to import.
#   bash scripts/smoke-install.sh
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
T="$(mktemp -d)"
trap 'rm -rf "$T"' EXIT
(cd "$ROOT" && npm pack --pack-destination "$T" >/dev/null 2>&1)
cd "$T"
npm init -y >/dev/null 2>&1
npm i ./supersuit-voice-field-*.tgz react@19 react-dom@19 >/dev/null 2>&1
cat > smoke.mjs <<'JS'
import { renderToString } from 'react-dom/server'
import { createElement as h } from 'react'
import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import * as vf from '@supersuit/voice-field'
const html = renderToString(h('div', { className: 'vf-theme-night' }, h(vf.VoiceField, { store: vf.memoryStore(), id: 'n', label: 'Note', value: '', onChange() {}, multiline: true, onSend() {} })))
const ok = html.includes('data-voice-field') && html.includes('aria-pressed="false"') && html.includes('aria-label="Send"') && html.includes('aria-label="Say it: Note"')
const css = createRequire(import.meta.url).resolve('@supersuit/voice-field/styles.css')
console.log(`${Object.keys(vf).length} exports; render ${ok ? 'ok' : 'BAD'}; styles.css ${existsSync(css) ? 'ok' : 'BAD'}`)
if (!ok || !existsSync(css)) process.exit(1)
JS
node smoke.mjs
