import { describe, expect, it } from 'vitest'
import { defaultCatalog, type ComponentElement, type Screen, type Trait } from '@/model'
import { analyzeScreen, projectCoverage, screenCoverage } from './analyze'
import { sampleProject } from '@/sample'

const element = (id: string, componentId: string, extra: Partial<ComponentElement> = {}): ComponentElement =>
  ({ kind: 'component', id, componentId, label: id, intent: 'new', note: '', rect: { x: 0, y: 0, width: 10, height: 10 }, ...extra })
const screen = (elements: Screen['elements'], decisions: Screen['decisions'] = {}): Screen =>
  ({ id: 's', name: 'S', purpose: '', position: { x: 0, y: 0 }, size: { width: 100, height: 100 }, elements, decisions })
const kinds = (s: Screen) => analyzeScreen(s, defaultCatalog).map((r) => r.kind)
const withTraits = (...traits: Trait[]) => kinds(screen([element('a', 'text', { traits })]))

describe('analyzeScreen', () => {
  it('asks for nothing on an empty screen or one with only annotations', () => {
    expect(kinds(screen([]))).toEqual([])
    expect(kinds(screen([{ kind: 'note', id: 'n', text: 'x', rect: { x: 0, y: 0, width: 1, height: 1 } }]))).toEqual([])
  })

  it.each<[Trait, string[]]>([
    ['loads-data', ['filled', 'loading', 'slow', 'error', 'timeout', 'unauthorized', 'offline']],
    ['collection', ['filled', 'empty']],
    ['filterable', ['filled']],
    ['mutates', ['filled', 'unauthorized', 'offline', 'submitting', 'submit-error', 'submit-success']],
    ['destructive', ['filled', 'confirm']],
    ['user-input', ['filled', 'validation']],
    ['permissioned', ['filled', 'unauthorized']],
    ['long-content', ['filled', 'long-content']],
  ])('derives the states of the %s trait', (trait, expected) => {
    expect(withTraits(trait)).toEqual(expected)
  })

  it('needs both a collection and a filter for "no matches", even on different elements', () => {
    expect(kinds(screen([element('t', 'data-table'), element('q', 'search-input')]))).toContain('filtered-empty')
    expect(kinds(screen([element('t', 'data-table')]))).not.toContain('filtered-empty')
  })

  it('asks about partial failure only when two things load', () => {
    expect(kinds(screen([element('a', 'stat-tile')]))).not.toContain('partial')
    expect(kinds(screen([element('a', 'stat-tile'), element('b', 'stat-tile')]))).toContain('partial')
  })

  it('ignores elements marked for removal', () => {
    expect(kinds(screen([element('a', 'data-table', { intent: 'remove' })]))).toEqual([])
    expect(kinds(screen([element('a', 'data-table', { intent: 'remove' }), element('b', 'stat-tile')]))).not.toContain('partial')
  })

  it('lets element traits replace the catalog ones, including with none', () => {
    expect(kinds(screen([element('a', 'danger-button', { traits: [] })]))).toEqual(['filled'])
    expect(kinds(screen([element('a', 'button', { traits: ['mutates'] })]))).toContain('submit-error')
  })

  it('names the permissioned element for "no access" rather than everything that loads', () => {
    const req = analyzeScreen(screen([element('t', 'data-table'), element('d', 'danger-button')]), defaultCatalog).find((r) => r.kind === 'unauthorized')!
    expect(req.elementIds).toEqual(['d'])
  })

  it('reflects decisions and counts coverage', () => {
    const s = screen([element('b', 'action-button')], { filled: { status: 'standard' }, offline: { status: 'skipped', reason: 'r' }, loading: { status: 'standard' } })
    const reqs = analyzeScreen(s, defaultCatalog)
    expect(reqs.map((r) => r.status)).toEqual(['standard', 'missing', 'skipped', 'missing', 'missing', 'missing'])
    // The stale "loading" decision is not required and must not count.
    expect(screenCoverage(s, defaultCatalog)).toEqual({ required: 6, decided: 2, missing: 4 })
  })

  it('keeps the sample at one decided, one partial and one undecided screen', () => {
    const p = sampleProject()
    const [first, second, third] = p.screens.map((s) => screenCoverage(s, p.catalog))
    expect(first!.missing).toBe(0)
    expect(second!.decided).toBeGreaterThan(0)
    expect(second!.missing).toBeGreaterThan(0)
    expect(third!.decided).toBe(0)
    expect(projectCoverage(p).missing).toBe(second!.missing + third!.missing)
  })
})
