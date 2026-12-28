import { describe, expect, it } from 'vitest'
import { projectSchema, type Project } from '@/model'
import { sampleProject } from '@/sample'
import { analyzeScreen } from './analyze'
import { buildPacket, packetGaps } from './packet'
import { STATE_LABELS } from './standard'

const files = (p: Project) => Object.fromEntries(buildPacket(p).map((f) => [f.path, f.content])) as Record<string, string>
const section = (content: string, heading: string) => content.split(`\n## ${heading}`)[1]?.split('\n## ')[0] ?? ''

describe('sample project', () => {
  it('passes the project schema, with unique element ids and its own copy each time', () => {
    const p = projectSchema.parse(sampleProject())
    const ids = p.screens.flatMap((s) => s.elements.map((e) => e.id))
    expect(new Set(ids).size).toBe(ids.length)
    expect(sampleProject().screens[0]).not.toBe(sampleProject().screens[0])
  })
})

describe('buildPacket', () => {
  it('produces the six files and the screenshot, with parseable flow.json and no screenshot data or pen points', () => {
    const f = files(sampleProject())
    expect(Object.keys(f).sort()).toEqual(['README.md', 'acceptance.md', 'components.md', 'flow.json', 'screens/invoices.svg', 'spec.md', 'states.md'])
    expect(JSON.parse(f['flow.json']!).links).toHaveLength(5)
    expect(f['flow.json']).not.toMatch(/data:image|points|screenshot/)
  })

  it('lists every undecided state as open, blocked and undecided, never as a criterion', () => {
    const p = sampleProject()
    const f = files(p)
    for (const screen of p.screens) {
      for (const req of analyzeScreen(screen, p.catalog).filter((r) => r.status === 'missing')) {
        const label = STATE_LABELS[req.kind]
        expect(section(f['spec.md']!, 'Open decisions')).toContain(`| ${screen.name} | ${label} |`)
        const states = section(f['states.md']!, screen.name)
        expect(states).toMatch(new RegExp(`\\| ${label} \\| Not decided[^\\n]*\\*\\*UNDECIDED\\*\\*`))
        const acceptance = section(f['acceptance.md']!, screen.name)
        expect(acceptance).toContain(`BLOCKED, ${label}: undecided`)
        expect(acceptance).not.toContain(`[ ] **${label}.**`)
      }
    }
    expect(f['spec.md']!.indexOf('## Open decisions')).toBeLessThan(f['spec.md']!.indexOf('## Goal'))
  })

  it('reports other gaps even when every state is decided', () => {
    const p = sampleProject()
    p.screens = [{ ...p.screens[0]!, elements: [], decisions: {} }]
    p.links = []
    p.goal = ''
    const open = section(files(p)['spec.md']!, 'Open decisions')
    expect(open).toContain('goal of the feature is not written')
    expect(open).toContain('no components are placed')
  })

  it('has no open decisions section for a complete project', () => {
    const p = sampleProject()
    p.screens = [p.screens[0]!]
    p.links = []
    expect(files(p)['spec.md']).not.toContain('Open decisions')
  })

  it('escapes pipes and newlines so table rows stay intact', () => {
    const p = sampleProject()
    p.screens[0]!.decisions.empty = { status: 'custom', description: 'A | B\nsecond line' }
    p.screens[1]!.name = 'Detail | v2'
    const f = files(p)
    expect(f['states.md']).toContain('| Empty | A \\| B<br>second line | custom |')
    expect(f['spec.md']).toContain('| Detail \\| v2 |')
    expect(f['components.md']).toContain("`'primary' \\| 'secondary'`")
  })

  it('uses the deviated numbers on that screen only', () => {
    const f = files(sampleProject())
    const first = section(f['acceptance.md']!, 'Invoices')
    expect(first).toContain('within 20 s')
    expect(first).toContain('after 5 s')
    expect(section(f['states.md']!, 'Invoices')).toContain('| 40 s | Timeout |')
    expect(section(f['states.md']!, 'Invoice detail')).toContain('| 20 s | Timeout (UNDECIDED) |')
    expect(section(f['acceptance.md']!, 'Invoice detail')).not.toContain('within 20 s')
  })

  it('keeps skipped states out of the criteria and gives their reason', () => {
    const first = section(files(sampleProject())['acceptance.md']!, 'Invoices')
    expect(first).not.toContain('[ ] **Offline.**')
    expect(first.split('### Out of scope')[1]).toContain('only used at a desk')
  })

  it('blocks a link whose source is being removed', () => {
    const p = sampleProject()
    const back = p.screens[1]!.elements.find((e) => e.id === 'det-back')!
    if (back.kind === 'component') back.intent = 'remove'
    const f = files(p)
    expect(f['acceptance.md']).toContain('BLOCKED, link to Invoices')
    expect(f['spec.md']).toContain('its source is marked for removal')
  })

  it('tells duplicate screen names apart', () => {
    const p = sampleProject()
    p.screens[1]!.name = 'Invoices'
    const flow = JSON.parse(files(p)['flow.json']!)
    expect(flow.links[0].from.screen).toBe('Invoices (invoices)')
    expect(flow.links[0].to.screen).toBe('Invoices (detail)')
  })

  it('includes a readable screenshot and names it in the spec', () => {
    const f = files(sampleProject())
    expect(Buffer.from(f['screens/invoices.svg']!, 'base64').toString()).toContain('<svg')
    expect(f['spec.md']).toContain('screens/invoices.svg')
  })

  it('says so when the standard makes a state unreachable', () => {
    const p = sampleProject()
    p.standard = { ...p.standard, timeoutMs: 2000, autoRetries: 0 }
    expect(files(p)['spec.md']).toContain('The slow message (3 s) can never appear')
    p.screens[1]!.decisions.slow = { status: 'standard' }
    const slow = files(p)['acceptance.md']!.split('\n').filter((l) => l.includes('Slow') && !l.includes('undecided'))
    expect(slow.length).toBeGreaterThan(0)
    expect(slow.every((l) => !l.includes('[ ]') || l.includes('Invoices'))).toBe(true)
  })

  it('does not put a standard time next to a custom rule', () => {
    const p = sampleProject()
    p.screens[0]!.decisions.slow = { status: 'custom', description: 'After 8 s, offer to email the result.' }
    const line = files(p)['acceptance.md']!.split('\n').find((l) => l.includes('email the result'))!
    expect(line).not.toContain('5 s')
  })

  it('treats a click without a condition as always, not as an open point', () => {
    const p = sampleProject()
    const gaps = packetGaps(p)
    p.links[0]!.condition = ''
    expect(packetGaps(p)).toBe(gaps)
    p.links[0]!.sourceElementId = null
    expect(packetGaps(p)).toBe(gaps + 1)
  })

  it('survives a hostile screenshot and reports it', () => {
    const p = sampleProject()
    Object.assign(p.screens[0]!, { id: '../../x', screenshot: 'data:image/svg+xml,<svg width="100%"/>' })
    p.links = []
    p.startScreenId = null
    const f = files(p)
    expect(Object.keys(f).some((path) => path.startsWith('screens/'))).toBe(false)
    expect(f['spec.md']).toContain('screenshot could not be read')
    p.screens[0]!.screenshot = `data:image/svg+xml,${'a'.repeat(300_000)}`
    expect(Object.keys(files(p))).toContain('screens/______x.svg')
  })

  it('turns questions in notes and buttons without a purpose into open decisions', () => {
    const p = sampleProject()
    const note = p.screens[1]!.elements.find((e) => e.kind === 'note')!
    Object.assign(note, { text: 'Shown to agents. Does a refund reopen the invoice? Ask finance.' })
    p.links = p.links.filter((l) => l.id !== 'l-cancel')
    const f = files(p)
    expect(f['spec.md']!.split('## Goal')[0]).toContain('Invoice detail: Does a refund reopen the invoice?')
    expect(f['acceptance.md']).toContain('BLOCKED, open question: Does a refund reopen the invoice?')
    expect(f['spec.md']).toContain('nothing says what Cancel (Button) does')
  })
})
