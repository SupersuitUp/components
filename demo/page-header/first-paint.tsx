// The first paint on a desktop beside the live one: the same header, as the server sends it (the phone's markup, in the
// shell) and as the page settles. Each pair must be the same picture. Read by a person and by scripts that measure it.
import { createRoot } from 'react-dom/client'
import { PageHeader, ShellContext, type PageHeaderProps } from '../../src/page-header/index.js'
import '../../src/page-header/styles.css'

const icon = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14" /></svg>
const states: [string, PageHeaderProps][] = [
  ['plain', { title: 'Expenses', back: { href: '#', label: 'Home' } }],
  ['one action', { title: 'Expenses', back: { href: '#', label: 'Home' }, actions: [{ label: 'Add', icon }] }],
  ['two actions', { title: 'Superprojects', back: { href: '#', label: 'Home' }, actions: [{ label: 'How to update', icon, main: true }, { label: 'Activity', icon }] }],
  ['deep', { title: 'Lunch with Ada', back: { href: '#', label: 'Expenses' }, deep: true }],
  ['quiet title', { title: 'A photo', back: { href: '#', label: 'Home' }, quietTitle: true }],
  ['rule', { title: 'Question', back: { href: '#', label: 'Questions' }, ruleWidth: '608px' }],
  ['list pane', { title: 'Questions', back: { href: '#', label: 'Home' }, pane: 'list', actions: [{ label: 'Ask', icon }] }],
  ['detail pane', { title: 'Our gate', back: { href: '#', label: 'Home' }, pane: 'detail' }],
]
const One = ({ desktop, p }: { desktop: boolean; p: PageHeaderProps }) => (
  <ShellContext.Provider value={{ inShell: true, desktop, appName: 'Demo' }}><PageHeader {...p} /></ShellContext.Provider>
)
createRoot(document.getElementById('root')!).render(
  <div style={{ padding: 24, display: 'grid', gap: 28, maxWidth: 1000, background: '#F3E5D5' }}>
    {states.map(([name, p]) => <section key={name} data-pair={name}><div data-side="first"><One desktop={false} p={p} /></div><div data-side="live"><One desktop p={p} /></div></section>)}
  </div>,
)
