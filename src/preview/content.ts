// Deterministic placeholder content.
export const STATUSES = ['Active', 'Draft', 'Pending', 'Closed']
export const LONG = 'Extraordinarily long value that somebody pasted from a spreadsheet without reading it first, including every subsidiary and footnote'

export const pick = <T>(list: readonly T[], i: number) => list[i % list.length]!
export const amount = (i: number) => `$${(1240 + ((i * 3779) % 8600)).toLocaleString('en-US')}.00`
export const day = (i: number) => `${pick(['Mar', 'Apr', 'May', 'Jun'], i)} ${((i * 7) % 27) + 1}`

export function seed(label: string): number {
  let h = 0
  for (const ch of label) h = (h * 31 + ch.charCodeAt(0)) % 9973
  return h
}

/** "Sections: A, B | C" style labels give their own items; anything else gets neutral ones. */
export function items(label: string, fallback: string[]): string[] {
  const parts = label.split(/[,|/·]/).map((p) => p.trim()).filter(Boolean)
  return parts.length > 1 ? parts : fallback
}

const PEOPLE = ['Dana Whitfield', 'Sam Okafor', 'Priya Raman', 'Jonas Berg', 'Mei Tanaka', 'Luca Romano', 'Ana Flores', 'Theo Martin']

export interface Field { name: string; value: (i: number) => string }

const field = (name: string, value: (i: number) => string): Field => ({ name, value })
const NAME = field('Name', (i) => pick(PEOPLE, i))
const EMAIL = field('Email', (i) => `${pick(PEOPLE, i).split(' ')[0]!.toLowerCase()}@example.com`)
const STATUS = field('Status', (i) => pick(STATUSES, i))
const UPDATED = field('Updated', day)

/** Fields and columns recognised by a word. */
const FIELD_WORDS: [RegExp, Field][] = [
  [/\bamounts?\b|\bprice\b|\btotal\b/i, field('Amount', amount)],
  [/\breason\b/i, field('Reason', () => 'Charged twice')],
  [/\be-?mails?\b/i, EMAIL],
  [/\bnames?\b/i, NAME],
  [/\broles?\b/i, field('Role', (i) => pick(['Member', 'Admin', 'Viewer'], i))],
  [/\bstatus\b/i, STATUS],
  [/\bupdated\b/i, UPDATED],
  [/\bdates?\b/i, field('Date', day)],
  [/\bpassword\b/i, field('Password', () => '••••••••')],
  [/\baddress\b/i, field('Address', (i) => `${18 + i} Harbor Street`)],
  [/\bphone\b/i, field('Phone', (i) => `+1 555 ${String(142 + i).padStart(4, '0')}`)],
  [/\btitle\b|\bsubject\b/i, field('Title', () => 'Quarterly review')],
  [/\bnotes?\b|\bcomments?\b|\bmessage\b/i, field('Note', () => 'Sample note')],
]

const recognised = (text: string) => FIELD_WORDS.map(([word, f]) => ({ at: text.search(word), f }))
  .filter((x) => x.at >= 0)
  .sort((a, b) => a.at - b.at)
  .map((x) => x.f)

/** A note such as "Columns: name, email, role" names them outright, known words or not. */
function listed(note: string): Field[] {
  const list = /\b(?:columns?|fields?)\s*:\s*([^.;\n]+)/i.exec(note)?.[1]
  return (list?.split(/,|\band\b/i) ?? []).map((p) => p.trim()).filter(Boolean)
    .map((p) => recognised(p)[0] ?? field(p[0]!.toUpperCase() + p.slice(1), () => 'Sample value'))
}

function fieldsIn(label: string, note: string): Field[] {
  const explicit = listed(note)
  return [...new Set(explicit.length ? explicit : [...recognised(label), ...recognised(note)])]
}

/** Columns of a table, rows of a list, entries of a detail card. */
export function dataFields(label: string, note = ''): Field[] {
  const found = fieldsIn(label, note)
  if (!found.length) return [NAME, STATUS, UPDATED]
  // Something has to say whose row it is, unless the note spelled the columns out.
  return listed(note).length || found.includes(NAME) || found.includes(EMAIL) ? found : [NAME, ...found]
}

const NEUTRAL_FIELDS: [string, string][] = [['Details', 'Sample value'], ['Reference', 'REF-20418'], ['Note', 'Sample note']]

export function formFields(label: string, note = ''): [name: string, value: string][] {
  const found = fieldsIn(label, note)
  return found.length ? found.map((f) => [f.name, f.value(0)]) : NEUTRAL_FIELDS
}

const VERBS = /\b(refund|save|send|create|add|delete|remove|update|invite|pay|confirm|book|upload|publish|approve|reject|import|export|register|sign in|sign up|log in)\b/i

export function submitLabel(label: string): string {
  const verb = VERBS.exec(label)?.[1]
  return verb ? verb[0]!.toUpperCase() + verb.slice(1).toLowerCase() : 'Submit'
}
