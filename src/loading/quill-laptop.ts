// Universe kit prison-to-suit-sequence, freedom-site f565d05,
// app/supersuit/sequence/Stage.tsx (Device, drift and defs), scene.ts laptop.
// Keep Device in its own coordinates, with the frame's top left at (0,0).
const night = '#17171a'
const marble = '#f4f1ec'
const light = `color-mix(in srgb, ${marble} 35%, white)`
const deep = `color-mix(in srgb, ${night} 75%, black)`
const frame = `fill="${deep}" stroke="${marble}" stroke-opacity=".55" stroke-width="1.6"`
const kinds = ['#81ADFF', '#58E1D1', '#F8E18A', '#F49E39', '#DE6152', '#BA61B4']

// Sample the original Oklab drift at two clock positions. CSS crossfades them.
function drift(now: number, offset: number, white = 88) {
  const x = now * .3 + offset
  const i = Math.floor(x)
  return `color-mix(in oklab, ${light} ${white}%, color-mix(in oklab, ${kinds[i+1]} ${((x-i)*100).toFixed(1)}%, ${kinds[i]}))`
}

function screenLight(id: string, now: number) {
  return `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1" gradientTransform="rotate(${Math.sin(now*.4)*25} .5 .5)">
    <stop offset="0" stop-color="${light}"/>
    <stop offset=".35" stop-color="${drift(now, 0)}"/>
    <stop offset=".6" stop-color="${light}"/>
    <stop offset=".85" stop-color="${drift(now, 2.3)}"/>
    <stop offset="1" stop-color="${light}"/>
  </linearGradient>`
}

export const laptopDefs = screenLight('devlight', 0) + screenLight('drift', 4) + `
  <radialGradient id="halo">
    <stop offset="0" stop-opacity=".55" stop-color="${drift(0, .8, 84)}"/>
    <stop offset=".45" stop-opacity=".18" stop-color="${light}"/>
    <stop offset="1" stop-opacity="0" stop-color="${light}"/>
  </radialGradient>`

// The kit draws this lid pushed back to 2.3 wide for 1 tall. Beside a feather, seen from the front, that reads as
// squashed (the owner, 2026-12-18: "Why does the laptop look so wide?"), so the lid here keeps a real laptop's 16:10.
export const LID = { width: 188, height: 117.5 }
const glass = { width: LID.width - 16, height: LID.height - 16 }
const screen = `x="8" y="8" width="${glass.width}" height="${glass.height}" rx="4"`
const rows = [0,1,2].map(k => `<rect class="ss-q-row" style="--i:${k}"
  x="32" y="${(8 + glass.height * (.28 + k*.17)).toFixed(3)}" width="${(glass.width * (.72 - k*.16)).toFixed(2)}"
  height="3.744" rx="1" fill="${night}" opacity=".22"/>`).join('')

export const laptop = `<g class="ss-q-laptop" transform="translate(166.4 475.4) scale(1.4)">
  <rect width="${LID.width}" height="${LID.height}" rx="9" ${frame}/>
  <ellipse cx="94" cy="58" rx="180" ry="90" fill="url(#halo)"/>
  <rect ${screen} fill="url(#devlight)"/>
  <rect ${screen} class="ss-q-drift" fill="url(#drift)" opacity="0"/>
  ${rows}
  <path d="M-18 121.5 H206 L194 138.3 H-6Z" ${frame}/>
</g>`

// A tapped file lights at its edge with a faint tint of its kind, never a filled card (kit no-go context-as-fills-or-ribbon).
// The same dog-eared sheet in two gestures. Leaf reads documents, people, conversations.
const sheet = 'M-52 -68 H20 L52 -36 V68 H-52Z'
function page(tint?: string) {
  return `<path d="${sheet}" fill="url(#devlight)" stroke="#B98A47" stroke-width="5" stroke-linejoin="round"/>
    ${tint ? `<path class="ss-q-tint" d="${sheet}" fill="${tint}" fill-opacity=".18" stroke="${tint}" stroke-width="7" stroke-linejoin="round" opacity="0"/>` : ''}
    <path d="M20 -68 V-36 H52" fill="#B98A47"/>
    <path d="M-30 -14 H30 M-30 7 H22 M-30 28 H8" fill="none" stroke="${night}" stroke-opacity=".48" stroke-width="7" stroke-linecap="round"/>`
}

export const sheets = {
  skim: '',
  lift: `<g class="ss-q-page" opacity="0">${page()}</g>`,
  leaf: kinds.slice(0,3).map((colour,i) =>
    `<g class="ss-q-file" style="--i:${i};--file-y:${i === 1 ? 390 : 437}px" opacity="0">${page(colour)}</g>`).join(''),
}
