// Every row state, live, in Maison Dawn and Maison Night: `npx vite demo/row`. The themes are compiled from the
// records in themes/ at load, so the page reads the same variables an app's compiled theme sets.
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import '../../src/row/styles.css'
import { compileTheme } from '../../src/theme/compile.ts'
import dawn from '../../themes/maison-dawn.theme.json'
import night from '../../themes/maison-night.theme.json'
import { Fold, Row, RowList } from '../../src/row/index.js'

const style = document.createElement('style')
style.textContent = compileTheme(dawn as never).css + compileTheme(night as never).css
document.head.appendChild(style)

const Doc = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M7 3h7l5 5v13H7z" /><path d="M14 3v5h5" /></svg>
const PIC = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="#c0392b"/><rect x="8" y="8" width="24" height="24" fill="#f1c40f"/></svg>')
const H = ({ children }: { children: string }) => <p style={{ margin: '22px 0 8px', fontWeight: 600 }}>{children}</p>

function Band({ theme }: { theme: string }) {
  const [open, setOpen] = useState(true)
  const [closed, setClosed] = useState(false)
  return (
    <section className={theme} style={{ background: 'var(--background)', color: 'var(--foreground)', padding: '20px 16px 32px' }}>
      <H>1 Default, 4 unread, 3 selected, 7 ends</H>
      <RowList>
        <Row href="#1" title="Weekly sync" second="Ada and Bo, 45 minutes" lead={{ initials: 'AB' }} end={{ time: 'Tue' }} />
        <Row href="#2" title="Hiring plan" second="From Bo" lead={{ initials: 'BO', tone: 'accent' }} end={{ count: 3 }} unread />
        <Row href="#3" title="Lunch with Ada" second="$42.10, Meals" lead={{ icon: <Doc /> }} end={{ chevron: true }} selected />
        <Row href="#4" title="Selected and unread" second="Both at once" lead={{ icon: <Doc /> }} end={{ time: '9:41' }} selected unread />
        <Row href="#5" title="A row with no lead and no end" />
      </RowList>
      <H>5 Long title (two lines on a phone, one from 1024 px)</H>
      <RowList>
        <Row href="#6" title="Quarterly planning offsite with the whole founding team and the two new advisors" second="A second line that also runs much longer than the row can hold at this width" lead={{ initials: 'QP' }} end={{ time: 'Nov 28' }} />
      </RowList>
      <H>8 Fold open, 9 fold closed</H>
      <Fold label="Waiting on you" count={2} open={open} onToggle={setOpen}>
        <Row href="#7" title="Approve the draft" second="From Ada" end={{ chevron: true }} action={<button type="button" style={{ minHeight: 44, padding: '0 14px', borderRadius: 999, border: 0, background: 'var(--primary)', color: 'var(--primary-foreground)', font: 'inherit', fontWeight: 600 }}>Approve</button>} />
        <Row href="#8" title="Sign the lease" end={{ chevron: true }} />
      </Fold>
      <Fold label="Done" count={5} open={closed} onToggle={setClosed}>
        <Row href="#9" title="Rent" />
      </Fold>
      <H>A scaled photo lead stays in its circle (the family template's rule, 0.7.10)</H>
      <style>{'.fy-home-rows .ss-row-lead img { transform: scale(1.5); }'}</style>
      <RowList className="fy-home-rows">
        <Row href="#s" title="Co-witness" second="A tile picture scaled 1.5x, clipped round" lead={{ src: PIC }} end={{ chevron: true }} />
        <Row href="#t" title="With a badge" second="The badge sits outside the clip" lead={{ src: PIC, badge: <Doc /> }} end={{ time: '12m' }} />
      </RowList>
      <H>Desktop list pane look</H>
      <div style={{ maxWidth: 360, background: 'var(--background)', borderRight: '1px solid var(--border)' }}>
        <RowList look="pane">
          <Row href="#a" title="Weekly sync" second="Ada and Bo" lead={{ initials: 'AB' }} end={{ time: 'Tue' }} selected />
          <Row href="#b" title="Board prep" second="Bo" lead={{ initials: 'BO' }} end={{ time: 'Mon' }} unread />
        </RowList>
      </div>
    </section>
  )
}

createRoot(document.getElementById('root')!).render(<><Band theme="theme-maison-dawn" /><Band theme="theme-maison-night" /></>)
