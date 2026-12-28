// Deterministic placeholder content.
export const NAMES = ['Northwind Trading', 'Blue Harbor', 'Alder & Co', 'Summit Works', 'Juniper Labs', 'Fieldstone', 'Maple Freight', 'Orchid Studio']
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

/** Form fields recognised by a word in the form's label. Order here does not matter; the label's order does. */
const FIELD_WORDS: [RegExp, string, string][] = [
  [/\bamounts?\b|\bprice\b|\btotal\b/i, 'Amount', '4,820.00'],
  [/\breason\b/i, 'Reason', 'Charged twice'],
  [/\be-?mail\b/i, 'Email', 'dana@example.com'],
  [/\bname\b/i, 'Name', 'Dana Whitfield'],
  [/\bdate\b/i, 'Date', 'May 14'],
  [/\bpassword\b/i, 'Password', '••••••••'],
  [/\baddress\b/i, 'Address', '18 Harbor Street'],
  [/\bphone\b/i, 'Phone', '+1 555 0142'],
  [/\btitle\b|\bsubject\b/i, 'Title', 'Quarterly review'],
  [/\bnotes?\b|\bcomments?\b|\bmessage\b/i, 'Note', 'Net 30'],
]
const NEUTRAL_FIELDS: [string, string][] = [['Details', 'Sample value'], ['Reference', 'REF-20418'], ['Note', 'Net 30']]

export function formFields(label: string): [name: string, value: string][] {
  const found = FIELD_WORDS.map(([word, name, value]) => ({ at: label.search(word), name, value }))
    .filter((f) => f.at >= 0)
    .sort((a, b) => a.at - b.at)
  return found.length ? found.map((f) => [f.name, f.value]) : NEUTRAL_FIELDS
}

const VERBS = /\b(refund|save|send|create|add|delete|remove|update|invite|pay|confirm|book|upload|publish|approve|reject|import|export|register|sign in|sign up|log in)\b/i

export function submitLabel(label: string): string {
  const verb = VERBS.exec(label)?.[1]
  return verb ? verb[0]!.toUpperCase() + verb.slice(1).toLowerCase() : 'Submit'
}
