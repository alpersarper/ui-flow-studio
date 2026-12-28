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
