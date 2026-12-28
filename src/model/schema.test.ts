import { describe, expect, it } from 'vitest'
import { sampleProject } from '@/sample'
import { projectSchema, type Project } from './schema'

const rejects = (change: (p: Project) => void) => {
  const p = structuredClone(sampleProject())
  change(p)
  return !projectSchema.safeParse(p).success
}

describe('projectSchema', () => {
  it('rejects dangling references', () => {
    expect(rejects((p) => { p.links[0]!.targetScreenId = 'gone' })).toBe(true)
    expect(rejects((p) => { p.links[0]!.sourceScreenId = 'gone' })).toBe(true)
    expect(rejects((p) => { p.links[0]!.sourceElementId = 'gone' })).toBe(true)
    // An element of another screen is just as dangling.
    expect(rejects((p) => { p.links[0]!.sourceElementId = 'det-back' })).toBe(true)
    expect(rejects((p) => { p.startScreenId = 'gone' })).toBe(true)
    expect(rejects((p) => { p.catalog = { ...p.catalog, components: p.catalog.components.filter((c) => c.id !== 'form') } })).toBe(true)
    expect(rejects((p) => { p.screens.push(p.screens[0]!) })).toBe(true)
  })

  it('accepts screen-level links and rejects blank skip reasons', () => {
    expect(rejects((p) => { p.links[0]!.sourceElementId = null })).toBe(false)
    expect(rejects((p) => { p.screens[0]!.decisions.offline = { status: 'skipped', reason: '  ' } })).toBe(true)
  })
})
