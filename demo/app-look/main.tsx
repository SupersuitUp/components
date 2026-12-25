// The parts of 2026-12-24 together, as an app's home and a few screens would hold them, by day and by night, in the colours
// of five sample apps. Run it: npx vite demo/app-look   (?part=face draws one part alone, for its spec's picture)
import { useState, type CSSProperties, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { appThemeVars, nightOf, type AppColors } from '../../src/theme/app.js'
import { AppearanceChoice } from '../../src/appearance/index.js'
import { Backdrop } from '../../src/backdrop/index.js'
import { Button, ButtonRow } from '../../src/button/index.js'
import { Card } from '../../src/card/index.js'
import { Disclosure } from '../../src/disclosure/index.js'
import { Face, Faces, People, faceTones } from '../../src/face/index.js'
import { HomeHeader } from '../../src/home-header/index.js'
import { Prints } from '../../src/prints/index.js'
import { Row, RowList } from '../../src/row/index.js'
import { NoticeList } from '../../src/notice-list/index.js'
import '../../src/notice-list/styles.css'
import '../../src/empty-state/styles.css'
import { SwitchList, SwitchRow } from '../../src/switch-row/index.js'
import { Reactions } from '../../src/reactions/index.js'
import { ChoiceChips } from '../../src/choice-chips/index.js'
import '../../src/appearance/styles.css'
import '../../src/backdrop/styles.css'
import '../../src/button/styles.css'
import '../../src/card/styles.css'
import '../../src/disclosure/styles.css'
import '../../src/face/styles.css'
import '../../src/home-header/styles.css'
import '../../src/prints/styles.css'
import '../../src/row/styles.css'
import '../../src/switch-row/styles.css'
import '../../src/reactions/styles.css'
import '../../src/choice-chips/styles.css'

const apps: { id: string; name: string; c: AppColors; serif?: string }[] = [
  { id: 'terracotta', name: 'The Marlow family', c: { bg: '#FBF7F2', ink: '#2B2320', muted: '#8A7F78', accent: '#D9825B', hairline: '#EFE7DE' }, serif: 'Georgia, serif' },
  { id: 'fern', name: 'Day Ones', c: { bg: '#F6F4EE', ink: '#1F2422', muted: '#7C817E', accent: '#2F6B5A', hairline: '#E8E4DA' } },
  { id: 'lagoon', name: 'Baby Noor', c: { bg: '#FDF6DD', ink: '#1E4E5A', muted: '#55767C', accent: '#A63D4E', hairline: '#EBCFCB' } },
  { id: 'rose', name: 'Us', c: { bg: '#FAF7F2', ink: '#1F1A17', muted: '#8A7F76', accent: '#E0566B', hairline: '#E8E1D8' }, serif: 'Georgia, serif' },
  { id: 'island', name: 'Liberty Island', c: { bg: '#F5F8F7', ink: '#1E2B2F', muted: '#7A8B8E', accent: '#3E8A7E', hairline: '#E1EAE8' } },
]
// Made-up scenes, drawn here: a beach, a cake and a garden. No real picture is ever in a demo.
const scene = (a: string, b: string, c: string, d: string) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect width="200" height="200" fill="${a}"/><circle cx="142" cy="58" r="26" fill="${b}"/><path d="M0 128Q50 98 100 122T200 112V200H0Z" fill="${c}"/><path d="M0 164Q60 140 120 162T200 156V200H0Z" fill="${d}"/></svg>`)
const pics = [scene('#F6C9A0', '#FFF1CF', '#5E8C9A', '#2F5D6B'), scene('#CFE3E6', '#FFFFFF', '#8FB58A', '#557F57'), scene('#E9B7B0', '#FBE7C6', '#A7617A', '#6A3B57')]
const who = [{ id: 'mum', name: 'Mum', fresh: 2, href: '#' }, { id: 'teo', name: 'Teo', fresh: 1, href: '#' }, { id: 'june', name: 'Aunt June', href: '#' }, { id: 'sol', name: 'Sol', href: '#' }, { id: 'ike', name: 'Ike', href: '#' }]
// Everyone, in the order they joined. Every face, print and row takes its colour from here, so Teo is one colour everywhere.
const joined = who.map((p) => p.id), tones = faceTones(joined)
const I = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
const search = 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM21 21l-4.3-4.3', gear = 'M4 7h10M18 7h2M4 17h2M10 17h10M16 4.5v5M8 14.5v5', camera = 'M4 8h3l2-3h6l2 3h3v11H4ZM12 16.5a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4Z', mic = 'M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3ZM6 11.5a6 6 0 0 0 12 0M12 17.5V21', image = 'M4 5h16v14H4ZM4 16l5-5 4 4 3-3 4 4M15 9.5h.01', plus = 'M12 5v14M5 12h14'

function Home({ name }: { name: string }) {
  const [on, setOn] = useState(true)
  const [pick, setPick] = useState('week')
  return <>
    <HomeHeader name={name} line="Thursday, December 24" actions={[{ label: 'Search', icon: <I d={search} />, href: '#' }, { label: 'Settings', icon: <I d={gear} />, href: '#' }]}>
      <People people={who} everyone={joined} end={{ label: 'Invite', href: '#', icon: <I d={plus} /> }} />
    </HomeHeader>
    <div style={{ display: 'grid', gap: 20, padding: '18px 16px 28px' }}>
      <Card lead={<Prints prints={pics.map((src, i) => ({ id: String(i), src, by: who[i % 2], tone: tones[who[i % 2].id] }))} />} title="3 new moments" line="From Mum and Teo" actions={<Button look="accent">See them</Button>} />
      <ButtonRow>
        <Button look="main" icon={<I d={camera} />}>Camera</Button>
        <Button icon={<I d={image} />} aria-label="Choose photos">Photos</Button>
        <Button icon={<I d={mic} />} aria-label="Record a voice note">Voice</Button>
      </ButtonRow>
      <RowList look="card">
        <Row title="Stories" second="Teo wrote about the lake house" lead={{ icon: <I d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3ZM5 17a3 3 0 0 1 3-3h11" /> }} href="#" end={{ count: 2 }} />
        <Row title="Questions" second="What did you want to be at ten?" lead={{ icon: <I d="M9 9a3 3 0 1 1 4.5 2.6c-.9.5-1.5 1.1-1.5 2.4M12 17.5h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" /> }} href="#" end={{ chevron: true }} />
      </RowList>
      <ChoiceChips label="Show" mode="one" value={pick} onChange={(v) => v && setPick(v)} options={[{ value: 'week', label: 'This week' }, { value: 'year', label: 'This year' }, { value: 'all', label: 'All' }]} />
      <SwitchList label="Alerts"><SwitchRow label="Someone shares a moment" help={on ? 'Your phone buzzes' : 'Off'} checked={on} onChange={setOn} /><SwitchRow label="Quiet at night" help="From 10 pm to 7 am" checked={false} onChange={() => {}} /></SwitchList>
      <AppearanceChoice />
      <Disclosure look="card" label="Earlier" count={14}>Moments from before this week.</Disclosure>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 15, color: 'var(--muted-foreground)' }}><Faces label="Seen by" people={who} everyone={who.map((p) => p.id)} />Seen by Mum, Teo and 3 more</div>
    </div>
  </>
}

const parts: Record<string, () => ReactNode> = {
  button: () => <div style={{ display: 'grid', gap: 14, padding: 20, justifyItems: 'start' }}><Button look="main">Share</Button><Button look="accent" count={3}>See what is new</Button><Button icon={<I d={image} />}>Choose photos</Button><Button look="quiet">Not now</Button><Button look="danger">Delete this moment</Button><Button look="main" busy busyWords="Sending">Send</Button><Button disabled>Send</Button><Button look="main" size="large" wide>Continue</Button><Button size="small">Edit</Button></div>,
  face: () => <div style={{ display: 'grid', gap: 22, padding: 20 }}><People people={who} everyone={joined} end={{ label: 'Invite', href: '#', icon: <I d={plus} /> }} /><div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>{[72, 56, 40, 28].map((s, i) => <Face key={s} person={who[i]} tone={tones[who[i].id]} size={s} />)}<Face person={{ id: 'x', name: 'Photo Person', src: pics[0] }} size={56} /></div><Faces label="Seen by" people={who} everyone={joined} size={32} /></div>,
  prints: () => <div style={{ display: 'flex', flexWrap: 'wrap', gap: 30, padding: 24 }}>{[1, 2, 3].map((n) => <Prints key={n} prints={pics.slice(0, n).map((src, i) => ({ id: String(i), src, by: who[i], tone: tones[who[i].id] }))} />)}<Prints prints={[{ id: 'v', words: 'We got the last table by the window and the soup was better than mine', by: who[2], tone: tones[who[2].id] }]} /></div>,
  card: () => <div style={{ display: 'grid', gap: 18, padding: 20 }}><Card lead={<Prints prints={pics.map((src, i) => ({ id: String(i), src, by: who[i], tone: tones[who[i].id] }))} />} title="3 new moments" line="From Mum and Teo" actions={<Button look="accent">See them</Button>} /><Card title="Ask Aunt June about 1974" line="She has not answered a question this week." actions={<><Button look="main">Ask her</Button><Button look="quiet">Later</Button></>} /><Card look="well" title="You are all caught up" line="Sol saw your last photo at 4:10 pm." /></div>,
  reactions: () => <ReactionsPart />,
  'switch-row': () => <div style={{ padding: 20 }}><SwitchList label="Alerts"><SwitchRow label="Someone shares a moment" help="Your phone buzzes" checked onChange={() => {}} /><SwitchRow label="Quiet at night" help="From 10 pm to 7 am" checked={false} onChange={() => {}} /><SwitchRow label="Weekly letter" help="Every Sunday" checked onChange={() => {}} status={{ state: 'failed', words: 'That did not save. Tap to try again.' }} /><SwitchRow label="Large text" checked={false} disabled reason="Your phone sets this" onChange={() => {}} /></SwitchList></div>,
  disclosure: () => <div style={{ display: 'grid', gap: 16, padding: 20 }}><Disclosure look="card" label="Earlier" count={14}>Moments from before this week.</Disclosure><Disclosure look="card" label="How this works" startOpen>Anyone here can add a photo, a video or a voice note. Everyone sees it once.</Disclosure><Disclosure label="More settings">Hidden</Disclosure></div>,
  'home-header': () => <div style={{ paddingBottom: 20 }}>{['Us', 'The Marlow family', 'Bartholomew and Seraphina Oyelaran'].map((n) => <HomeHeader key={n} name={n} line="Thursday, December 24" actions={[{ label: 'Search', icon: <I d={search} />, href: '#' }, { label: 'Settings', icon: <I d={gear} />, href: '#' }]} />)}</div>,
  'notice-list': () => <NoticeList look="card" tones={tones} hasOlder={false} onOpen={() => {}} onMarkAll={() => {}} groups={{
    today: [
      { id: 'n1', avatar: { initials: 'M', id: 'mum', name: 'Mum' }, tileIcon: <I d={camera} />, sentence: <><b>Mum</b> shared 2 moments</>, detail: 'Open to see them', forYou: true, when: '12m', unread: true },
      { id: 'n2', avatar: { initials: 'T', id: 'teo', name: 'Teo' }, tileIcon: <I d={mic} />, sentence: <><b>Teo</b> left a voice note</>, detail: 'One minute to hear', when: '1h', unread: true },
      { id: 'n3', avatar: { initials: 'AJ', id: 'june', name: 'Aunt June' }, tileIcon: <I d={image} />, sentence: <><b>Aunt June</b> answered your question</>, detail: 'What did you want to be at ten?', when: '3h', unread: false },
    ],
    earlier: [
      { id: 'n4', avatar: { initials: 'S', id: 'sol', name: 'Sol' }, tileIcon: <I d={camera} />, sentence: <><b>Sol</b> and <b>Ike</b> loved your moment</>, detail: 'On your moment from Thursday', when: 'Thu', unread: false },
      { id: 'n5', avatar: { src: pics[1], id: 'ike', name: 'Ike' }, sentence: <><b>Ike</b> joined</>, detail: 'Say hello', when: 'Wed', unread: false },
    ] }} />,
  appearance: () => <div style={{ padding: 20 }}><AppearanceChoice /></div>,
}
const q = new URLSearchParams(location.search), one = q.get('part')
const looks = apps.filter((a) => !one || ['terracotta', 'lagoon'].includes(a.id)).flatMap((a) => [[a, a.c, 'day'], [a, nightOf(a.c), 'night']] as const)
// ?part=backdrop&app=rose&look=night draws one app's home alone, over its light, as its root layout would.
const alone = one === 'backdrop' ? apps.find((a) => a.id === (q.get('app') ?? 'terracotta')) : undefined
if (alone) {
  const root = document.getElementById('root')!, night = q.get('look') === 'night'
  document.body.style.margin = '0'
  for (const [k, v] of Object.entries(appThemeVars(night ? nightOf(alone.c) : alone.c, { display: alone.serif }))) document.documentElement.style.setProperty(k, String(v))
  const light = document.createElement('div')
  document.body.prepend(light)
  createRoot(light).render(<Backdrop />)
  createRoot(root).render(<div style={{ maxWidth: 1040, margin: '0 auto', color: 'var(--foreground)' }}><Home name={alone.name} /></div>)
} else createRoot(document.getElementById('root')!).render(
  <div style={{ display: 'flex', flexWrap: 'wrap' }}>
    {looks.map(([a, c, m]) => <div key={a.id + m} data-scope={`${a.id}-${m}`} style={{ width: 390, ...(appThemeVars(c, { display: a.serif }) as CSSProperties) }}>{one ? parts[one]?.() : <Home name={a.name} />}</div>)}
  </div>)

/** At rest, with some given, under a message, opened, and on a screen that is there to react. */
function ReactionsPart() {
  const quick = ['❤️', '😂', '🥹', '😮', '🔥', '🙏']
  const names = { ana: 'Ana', ben: 'Ben', cy: 'Cy' }
  const [marks, setMarks] = useState<{ by: string; emoji: string }[]>([{ by: 'ben', emoji: '❤️' }, { by: 'cy', emoji: '❤️' }, { by: 'ana', emoji: '🔥' }, { by: 'cy', emoji: '🎉' }])
  const [none, setNone] = useState<{ by: string; emoji: string }[]>([])
  const on = (set: typeof setMarks) => (emoji: string, value: boolean) => set((m) => (value ? [...m, { by: 'ana', emoji }] : m.filter((x) => !(x.by === 'ana' && x.emoji === emoji))))
  const read = (t: string) => (/\p{Extended_Pictographic}/u.test(t) ? [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(t.trim())].at(-1)!.segment : null)
  const all = { me: 'ana', names, quick, readEmoji: read }
  const p = { margin: '0 0 6px', fontSize: 16, lineHeight: 1.5 }
  return (
    <div style={{ padding: 20, display: 'grid', gap: 30 }}>
      <div><p style={p}>Nobody has reacted yet.</p><Reactions {...all} marks={none} onToggle={on(setNone)} /></div>
      <div><p style={p}>Three people have.</p><Reactions {...all} marks={marks} onToggle={on(setMarks)} /></div>
      <div><p style={p}><b>Ben</b> Keep this one for the wall by the door.</p><Reactions {...all} quiet marks={[]} onToggle={() => {}} /></div>
      <div id="opened" style={{ paddingBottom: 48 }}><p style={p}>Opened.</p><Reactions {...all} marks={marks} onToggle={on(setMarks)} /></div>
      <div><p style={p}>A screen that is there to react.</p><Reactions {...all} picksShown marks={[]} onToggle={() => {}} /></div>
    </div>
  )
}
