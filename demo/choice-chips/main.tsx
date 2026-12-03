// Every choice-chips state, live, in Maison Dawn and Maison Night: `npx vite demo/choice-chips`.
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import '../../src/choice-chips/styles.css'
import { compileTheme } from '../../src/theme/compile.ts'
import dawn from '../../themes/maison-dawn.theme.json'
import night from '../../themes/maison-night.theme.json'
import { ChoiceChips, type ChoiceOption } from '../../src/choice-chips/index.js'

const style = document.createElement('style')
style.textContent = compileTheme(dawn as never).css + compileTheme(night as never).css
document.head.appendChild(style)

const categories: ChoiceOption[] = ['Meals', 'Travel', 'Software', 'Office', 'Events', 'Books'].map((l) => ({ value: l.toLowerCase(), label: l }))
const withGifts: ChoiceOption[] = [...categories.slice(0, 3), { value: 'gifts', label: 'Gifts', disabled: true }]
const paid: ChoiceOption[] = [{ value: 'me', label: 'I paid' }, { value: 'company', label: 'The company paid' }]
const range: ChoiceOption[] = [{ value: '7', label: '7 days' }, { value: '30', label: '30 days' }, { value: '90', label: '90 days' }, { value: 'all', label: 'All', disabled: true }]
const long: ChoiceOption[] = [{ value: 'a', label: 'Personal card' }, { value: 'b', label: 'Company card' }, { value: 'c', label: 'Bank transfer' }, { value: 'd', label: 'Cash' }]

function Several({ label, options, initial, help }: { label: string; options: ChoiceOption[]; initial: string[]; help?: string }) {
  const [v, setV] = useState(initial)
  return <ChoiceChips mode="several" label={label} optional options={options} value={v} onChange={setV} help={help} />
}
function One({ label, options, initial, optional, help }: { label: string; options: ChoiceOption[]; initial: string | null; optional?: boolean; help?: (v: string | null) => string | undefined }) {
  const [v, setV] = useState(initial)
  return <ChoiceChips mode="one" label={label} optional={optional} required={!optional} options={options} value={v} onChange={setV} help={help?.(v)} />
}

function Band({ theme }: { theme: string }) {
  const gap = { marginBottom: 24 }
  return (
    <section className={theme} style={{ background: 'var(--background)', color: 'var(--foreground)', padding: '20px 16px 32px' }}>
      <div style={gap}><Several label="1 Category, none chosen" options={categories.slice(0, 3)} initial={[]} /></div>
      <div style={gap}><Several label="2 and 3 Category, several chosen (wraps on a phone)" options={categories} initial={['meals', 'software']} /></div>
      <div style={gap}><Several label="4 Category, a disabled option" options={withGifts} initial={['travel']} help="Gifts need a receipt first." /></div>
      <div style={gap}><One label="7 Paid with, optional, none chosen" options={paid} initial={null} optional /></div>
      <div style={gap}><One label="8 Paid with, one chosen" options={paid} initial="company" help={(v) => (v === 'company' ? 'The company paid, so nothing is paid back to you.' : undefined)} /></div>
      <div style={gap}><One label="9 Range, a disabled option" options={range} initial="30" /></div>
      <div style={gap}><One label="10 Paid by, too wide for a track on a phone" options={long} initial="b" /></div>
    </section>
  )
}

createRoot(document.getElementById('root')!).render(<><Band theme="theme-maison-dawn" /><Band theme="theme-maison-night" /></>)
