// npm run build && node scripts/build-quill-preview.mjs [output.html]
// Render the actual library once. The phone needs neither React nor a server.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { homedir } from 'node:os'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { QuillLoader, QUILL_LOOP_MS, QUILL_LINE_MS, QUILL_LINES, QUILL_READING_LINES, quillLine } from '../dist/loading/index.js'
import { compileTheme } from '../dist/theme/index.js'

const out = process.argv[2] ?? join(homedir(), 'Documents/github-repos/garys-supersuit/documents/media/2026-12-14-feather-loading/preview.html')
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const themes = ['dawn','night'].map(name => compileTheme(JSON.parse(read('themes/maison-' + name + '.theme.json'))).css.split('@utility')[0]).join('\n')
const descriptions = {
  write: 'The nib signs a little flourish, then lifts as the ink fades.',
  fill: 'Six streaks fill the feather from base to tip.',
  float: 'The quill drifts in a figure eight and lets one drop fall.',
}
const reading = {
  leaf: 'Three files fan out of the screen, and the quill taps through them.',
  lift: 'A page rises from the laptop and turns to light in the feather.',
  skim: 'The nib follows each line across the screen.',
}
const seeds = [0,2,1,0,1,5]
const lines = []
const cards = Object.entries({...reading, ...descriptions}).map(([motion, description], i) => {
  const pool = motion in reading ? QUILL_READING_LINES : QUILL_LINES
  lines.push(Array.from({length:pool.length}, (_,turn) => quillLine(turn,seeds[i],'your Mac',pool).text))
  function draw(size) {
    return renderToStaticMarkup(createElement(QuillLoader, {
      motion, size, seed: seeds[i], host: 'your Mac', words: size === 'inline' ? (motion in reading ? 'Reading your Mac' : 'Reading the choice') : undefined,
    }), { identifierPrefix: motion + size }).replace('data-shown="false"', 'data-shown="true"')
  }
  return `<article id="${motion}" data-index="${i}">
    <header><h2><small>0${i+1}</small>${motion}</h2><time>${QUILL_LOOP_MS[motion]/1000} s</time></header>
    <p>${description}</p><section>${draw('page')}</section>
    <footer>${draw('inline')}<small>Inline</small></footer>
  </article>`
})
mkdirSync(dirname(out), {recursive:true})
writeFileSync(out, `<!doctype html>
<html lang="en" data-theme="maison-dawn">
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Pluma at work · Supersuit</title>
<style>
${themes}
${read('src/loading/styles.css')}
${read('src/loading/quill-loader.css')}
* { box-sizing:border-box }
body { margin:0 auto; padding:clamp(22px,5vw,76px) 4vw; max-width:1360px; background:var(--background); color:var(--foreground); font:400 16px/1.45 var(--font-text) }
header,nav,footer,.intro,label { display:flex; align-items:center; justify-content:space-between }
.intro { flex-wrap:wrap; gap:16px; margin-bottom:28px }
h1,h2 { font:400 clamp(46px,5.6vw,82px)/1.1 "DM Serif Display",Georgia,serif; margin:6px 0 0; letter-spacing:-.045em }
h2 { display:flex; align-items:center; font-size:34px; text-transform:capitalize; margin:0; letter-spacing:-.03em }
small,time { font:600 11px/1.3 var(--font-text); text-transform:uppercase; letter-spacing:.15em; color:var(--muted-foreground) }
time { font-variant-numeric:tabular-nums; text-transform:none; letter-spacing:.04em; font-size:13px }
h2 small { margin-right:12px; border-right:1px solid var(--input); padding-right:12px }
nav { gap:22px; font-size:14px }
label { gap:8px; min-height:44px; cursor:pointer }
input { appearance:none; margin:0; padding:3px; width:38px; height:24px; border:1px solid var(--input); border-radius:20px; background:var(--card); cursor:pointer }
input:before { display:block; content:""; background:var(--muted-foreground); border-radius:50%; width:16px; height:16px }
input:checked { background:var(--primary); border-color:var(--primary) }
input:checked:before { transform:translateX(14px); background:var(--primary-foreground) }
main { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:18px }
article { background:var(--card); border:1px solid var(--border); border-radius:22px; padding:26px clamp(16px,2vw,32px) 14px; box-shadow:0 6px 16px #1c213308; display:flex; flex-direction:column }
p { color:var(--muted-foreground); font-size:15px; margin:10px 0 0; min-height:3em; max-width:33ch }
section { flex:1; display:grid; align-items:center; padding:32px 0 54px }
footer { gap:4px; border-top:1px solid var(--border); padding-top:14px }
footer small { font-size:10px }
[hidden] { display:none }
#reading { grid-column:1/-1; margin-top:16px }
main.single #reading { display:none }
main.single { grid-template-columns:minmax(0,480px); justify-content:center }
@media(max-width:1000px) {
  main { grid-template-columns:1fr }
  body { max-width:560px }
  .intro { gap:8px; margin-bottom:16px }
  nav { width:100% }
  article { padding:20px 20px 12px }
  section { padding:10px 0 30px }
  p { min-height:0 }
}
</style>
<div class="intro"><div><small>Supersuit &nbsp; / &nbsp; Loading study</small><h1>Pluma at work</h1></div>
<nav><label><input type="checkbox" id="reduce" role="switch">Reduced motion</label>
<label><input type="checkbox" id="night" role="switch">Dark</label></nav></div>
<main>${cards.slice(0,3).join('')}<h2 id="reading">Without the laptop</h2>${cards.slice(3).join('')}</main>
<script>
const query = new URLSearchParams(location.search)
const only = query.get('only')
const shot = query.has('shot') ? Math.max(0,Number(query.get('shot')) || 0)*1000 : null
const words = ${JSON.stringify(lines).replaceAll('<','\\u003c')}
const interval = ${QUILL_LINE_MS}
const reduce = document.querySelector('#reduce'), night = document.querySelector('#night')
const preferred = matchMedia('(prefers-reduced-motion: reduce)')
reduce.checked = preferred.matches
night.onchange = () => document.documentElement.dataset.theme = night.checked ? 'maison-night' : 'maison-dawn'
const cards = Array.from(document.querySelectorAll('article'))
if (cards.some(card => card.id === only)) {
  document.querySelector('main').className = 'single'
  cards.forEach(card => { card.hidden = card.id !== only })
}
function rotate(turn) {
  for (const card of cards) {
    const copy = card.querySelector('section .ss-q-copy')
    const base = copy.lastElementChild
    function line(i,phase) {
      const node = base.cloneNode(true)
      const text = words[card.dataset.index][i % words[card.dataset.index].length], cut = text.lastIndexOf(' ') + 1
      const end = node.querySelector('.ss-q-end')
      while (node.firstChild !== end) node.firstChild.remove()
      node.prepend(text.slice(0, cut))
      end.firstChild.data = text.slice(cut)
      node.dataset.phase = phase
      return node
    }
    if (!turn) copy.replaceChildren(line(0,'first'))
    else copy.replaceChildren(line(turn-1,'out'),line(turn,'in'))
  }
}
let timer
function play() {
  clearInterval(timer)
  if (shot !== null) document.querySelectorAll('[style*="animation-delay"]').forEach(el => {
    el.style.removeProperty('animation-delay')
    el.style.removeProperty('animation-play-state')
  })
  const still = reduce.checked || preferred.matches
  document.querySelectorAll('[data-motion]').forEach(el => el.dataset.motion = still ? 'still' : 'moving')
  let turn = still ? 0 : Math.floor(shot/interval)
  rotate(turn)
  if (still) return
  if (shot === null) timer = setInterval(() => rotate(++turn),interval)
  else for (const anim of document.getAnimations()) {
    const el = anim.effect.target
    const elapsed = el.closest('.ss-q-copy') ? shot % interval : shot
    el.style.animationDelay = (anim.effect.getTiming().delay - elapsed) + 'ms'
    el.style.animationPlayState = 'paused'
  }
}
reduce.onchange = play
preferred.onchange = () => { reduce.checked = preferred.matches; play() }
play()
</script></html>`)
console.log(out)
