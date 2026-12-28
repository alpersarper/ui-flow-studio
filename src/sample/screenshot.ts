const text = (x: number, y: number, value: string, size = 14, fill = '#3f4a5a', weight = 400) =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-weight="${weight}">${value}</text>`
const box = (x: number, y: number, w: number, h: number, fill: string, stroke = 'none', r = 6) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}"/>`

const ROWS: [string, string, string, string, string][] = [
  ['INV-2041', 'Juniper Bakery', '12 Dec', '$480.00', 'Paid'],
  ['INV-2040', 'Harbor Dental Studio', '11 Dec', '$1,260.00', 'Paid'],
  ['INV-2039', 'Maple Street Books', '11 Dec', '$96.50', 'Open'],
  ['INV-2038', 'Northwind Cycling Club', '09 Dec', '$310.00', 'Paid'],
  ['INV-2037', 'Quill and Co', '08 Dec', '$75.00', 'Overdue'],
  ['INV-2036', 'Bluebird Florist', '08 Dec', '$212.40', 'Paid'],
  ['INV-2035', 'Cedar Yoga', '05 Dec', '$640.00', 'Open'],
]
const STATUS: Record<string, [string, string]> = { Paid: ['#e3f1e8', '#1e6b44'], Open: ['#e8edf8', '#2b4a9b'], Overdue: ['#f8eedc', '#8a5a00'] }
const COLUMNS = [256, 420, 760, 920, 1100]

const rows = ROWS.map((row, i) => {
  const y = 196 + i * 52
  const [bg, fg] = STATUS[row[4]]!
  return `<path d="M232 ${y}H1248" stroke="#e6e9ee"/>${row.slice(0, 4).map((v, c) => text(COLUMNS[c]!, y + 32, v, 14, c === 0 ? '#2456d6' : '#3f4a5a')).join('')}${box(1100, y + 14, 74, 24, bg, 'none', 12)}${text(1114, y + 31, row[4], 12, fg, 600)}`
}).join('')

const nav = ['Overview', 'Invoices', 'Customers', 'Products', 'Settings'].map((item, i) => {
  const y = 92 + i * 40
  const active = item === 'Invoices'
  return `${active ? box(12, y - 22, 176, 34, '#31405c') : ''}${text(28, y, item, 14, active ? '#ffffff' : '#aeb9cc', active ? 600 : 400)}`
}).join('')

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="800" viewBox="0 0 1280 800" font-family="system-ui, sans-serif">
<rect width="1280" height="800" fill="#f6f7f9"/>
<rect width="200" height="800" fill="#1d2739"/>${text(28, 44, 'Ledgerly', 18, '#ffffff', 700)}${nav}
${text(232, 56, 'Invoices', 26, '#16202a', 700)}
${box(232, 88, 320, 44, '#ffffff', '#cfd5dd')}${text(248, 115, 'Search invoices', 14, '#8791a0')}
${box(568, 88, 180, 44, '#ffffff', '#cfd5dd')}${text(584, 115, 'All statuses')}<path d="M722 107l6 6 6-6" fill="none" stroke="#6b7685" stroke-width="2"/>
${box(232, 152, 1016, 448, '#ffffff', '#d8dde4', 8)}
${['Number', 'Customer', 'Date', 'Amount', 'Status'].map((h, c) => text(COLUMNS[c]!, 180, h, 12, '#6b7685', 600)).join('')}${rows}
${text(256, 584, 'Showing 7 of 128', 12, '#6b7685')}
</svg>`

export const invoicesScreenshot = `data:image/svg+xml,${encodeURIComponent(svg)}`
