// Every page-header state, live, in Maison Dawn and Maison Night: `npx vite demo/page-header`. The phone form shows
// at every width outside the shell; the desktop forms are drawn inside a shell context that says "desktop".
import { createRoot } from 'react-dom/client'
import '../../src/page-header/styles.css'
import { compileTheme } from '../../src/theme/compile.ts'
import dawn from '../../themes/maison-dawn.theme.json'
import night from '../../themes/maison-night.theme.json'
import { PageHeader, ShellContext } from '../../src/page-header/index.js'

const style = document.createElement('style')
style.textContent = compileTheme(dawn as never).css + compileTheme(night as never).css
document.head.appendChild(style)

const Pen = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z" /></svg>
const Plus = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
const H = ({ children }: { children: string }) => <p style={{ margin: '22px 16px 6px', fontWeight: 600, fontSize: 14 }}>{children}</p>
const Desk = ({ children }: { children: React.ReactNode }) => <ShellContext.Provider value={{ inShell: true, desktop: true, appName: 'Cofounders' }}>{children}</ShellContext.Provider>
const box = { background: 'var(--background)', border: '1px solid var(--border)', borderRadius: 12, overflow: 'visible' as const, marginInline: 16 }

function Band({ theme }: { theme: string }) {
  return (
    <section className={theme} style={{ background: 'var(--background)', color: 'var(--foreground)', padding: '8px 0 32px' }}>
      <H>1 Phone, default</H>
      <div style={box}><PageHeader title="Lunch with Ada" back={{ href: '#', label: 'Expenses' }} actions={[{ label: 'Edit', icon: <Pen /> }]} /></div>
      <H>Phone, signed out, no parent name</H>
      <div style={box}><PageHeader title="Sign in" back={{ href: '#' }} signedIn={false} /></div>
      <H>4 Desktop, title row</H>
      <div style={box}><Desk><PageHeader title="Expenses" back={{ href: '#' }} actions={[{ label: 'New expense', icon: <Plus /> }]} /></Desk></div>
      <H>5 Desktop, detail pane</H>
      <div style={{ ...box, display: 'flex', flexWrap: 'wrap' }}>
        <div style={{ flex: '1 1 300px', minWidth: 0, borderRight: '1px solid var(--border)' }}><Desk><PageHeader title="Meetings" pane="list" back={{ href: '#' }} /></Desk></div>
        <div style={{ flex: '2 1 300px', minWidth: 0 }}><Desk><PageHeader title="Weekly sync with Ada and Bo about the hiring plan" pane="detail" back={{ href: '#' }} /></Desk></div>
      </div>
      <H>6 Desktop, deeper screen</H>
      <div style={box}><Desk><PageHeader title="Lunch with Ada" deep back={{ href: '#', label: 'Expenses' }} /></Desk></div>
    </section>
  )
}

createRoot(document.getElementById('root')!).render(<><Band theme="theme-maison-dawn" /><Band theme="theme-maison-night" /></>)
