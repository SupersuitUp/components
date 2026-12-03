// Reads a loading stylesheet as rules, so a test can ask which rules apply to server HTML no script has reached
// (SupersuitUp/components#3 and #5). Shared by the page loader's and the skeleton rows' cold-load tests.
export interface Rule { sel: string; body: string }

/** The rules outside any @media, @container or @keyframes block. */
export const topRules = (text: string): Rule[] => {
  const flat = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@(media|container)[^{]*\{([^{}]*\{[^}]*\})*\s*\}/g, '').replace(/@keyframes[^{]*\{([^{}]*\{[^}]*\})*\s*\}/g, '')
  return [...flat.matchAll(/([^{}]+)\{([^}]*)\}/g)].map((m) => ({ sel: m[1].trim(), body: m[2] }))
}
/** The rules inside the prefers-reduced-motion block. */
export const reducedRules = (text: string): Rule[] => {
  const m = text.replace(/\/\*[\s\S]*?\*\//g, '').match(/@media \(prefers-reduced-motion: reduce\) \{([\s\S]*?)\n\}/)
  return m ? [...m[1].matchAll(/([^{}]+)\{([^}]*)\}/g)].map((r) => ({ sel: r[1].trim(), body: r[2] })) : []
}
/** Classes and attributes in a selector: enough to rank the loading stylesheets' rules, which use no ids. */
export const specificity = (sel: string) => (sel.match(/\.[\w-]+|\[[^\]]+\]/g) ?? []).length
/** Each selector of each rule that matches `el`, one entry per selector. */
export const matching = (el: Element, rules: Rule[]): Rule[] =>
  rules.flatMap((r) => r.sel.split(/,(?![^(]*\))/).map((s) => s.trim()).filter((s) => el.matches(s)).map((s) => ({ sel: s, body: r.body })))
/** The winning rule (highest specificity, last on a tie) among those that set `prop`. */
export const winner = (el: Element, rules: Rule[], prop: string): Rule | undefined => {
  const set = matching(el, rules).filter((r) => new RegExp(`(^|;)\\s*${prop}:`).test(r.body))
  return set.reduce<Rule | undefined>((best, r) => (!best || specificity(r.sel) >= specificity(best.sel) ? r : best), undefined)
}
/** Server HTML put in the page as it arrives, with no script run. */
export const fromServer = (html: string) => { const host = document.createElement('div'); host.innerHTML = html; document.body.appendChild(host); return host }
