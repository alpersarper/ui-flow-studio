import { beforeEach, describe, expect, it } from 'vitest'
import { projectCoverage, screenCoverage } from '@/core'
import { defaultCatalog, projectSchema } from '@/model'
import { sampleProject } from '@/sample'
import { emptyProject, useProjectStore } from './project-store'

const store = () => useProjectStore.getState()
const project = () => store().project

beforeEach(() => store().startWith(sampleProject()))

describe('history', () => {
  it('undoes and redoes one action at a time, and a new edit drops the redo branch', () => {
    store().updateProject({ name: 'A' })
    store().updateProject({ name: 'B' })
    store().undo()
    expect(project().name).toBe('A')
    store().redo()
    expect(project().name).toBe('B')
    store().undo()
    store().updateProject({ name: 'C' })
    store().redo()
    expect(project().name).toBe('C')
    expect(store().future).toEqual([])
  })

  it('does nothing at either end, and loading clears history', () => {
    const before = project()
    store().undo()
    store().redo()
    expect(project()).toBe(before)
    store().updateProject({ name: 'A' })
    store().startWith(sampleProject())
    expect(store().past).toEqual([])
  })
})

describe('cascades', () => {
  it('removes links into and out of a removed screen and moves the start screen', () => {
    store().removeScreen('invoices')
    expect(project().links.map((l) => l.id)).toEqual(['l-refund', 'l-cancel', 'l-done'])
    expect(project().startScreenId).toBe('detail')
    expect(projectSchema.safeParse(project()).success).toBe(true)
    store().undo()
    expect(project().links).toHaveLength(5)
  })

  it('removes the links starting at a removed element in one undo step', () => {
    store().removeElement('detail', 'det-refund')
    expect(project().links.map((l) => l.id)).not.toContain('l-refund')
    expect(store().past).toHaveLength(1)
    expect(projectSchema.safeParse(project()).success).toBe(true)
  })
})

describe('guards', () => {
  it('refuses a catalog that lacks a placed component, leaving the project alone', () => {
    const before = project()
    expect(() => store().setCatalog({ name: 'x', components: defaultCatalog.components.filter((c) => c.id !== 'form') })).toThrow(/form/)
    expect(project()).toBe(before)
  })

  it('does not add the same link twice', () => {
    const id = store().addLink({ sourceScreenId: 'detail', sourceElementId: 'det-back', targetScreenId: 'invoices' })
    expect(id).toBe('l-back')
    expect(project().links).toHaveLength(5)
    expect(store().past).toHaveLength(0)
  })

  it('accepts the standard for missing states only', () => {
    const custom = project().screens[1]!.decisions.empty
    store().acceptStandard('detail')
    expect(project().screens[1]!.decisions.empty).toBe(custom)
    expect(projectCoverage(project()).missing).toBe(9)
  })

  it('makes a state undecided again with null', () => {
    store().setDecision('invoices', 'loading', null)
    expect(projectCoverage(project()).missing).toBe(16)
  })

  it('remembers what a written decision was made for, and bulk accept leaves a reopened one alone', () => {
    store().setDecision('refund', 'offline', { status: 'skipped', reason: 'Desk use only' })
    store().addElement('refund', { kind: 'component', id: 'extra', componentId: 'data-table', label: 'Extra', rect: { x: 0, y: 0, width: 10, height: 10 }, intent: 'new', note: '' })
    store().acceptStandard('refund')
    expect(project().screens[2]!.decisions.offline).toMatchObject({ status: 'skipped', decidedFor: ['ref-form'] })
    expect(screenCoverage(project().screens[2]!, project().catalog).missing).toBe(1)
  })

  it('can undo replacing the whole project', () => {
    const before = project()
    store().loadProject(emptyProject(before))
    expect(project().catalog).toBe(before.catalog)
    store().undo()
    expect(project()).toBe(before)
  })

  it('reopens decisions from files that never recorded what they were made for', () => {
    const old = sampleProject()
    expect(old.screens[1]!.decisions.empty).not.toHaveProperty('decidedFor')
    store().loadProject(old)
    expect(project().screens[1]!.decisions.empty).toHaveProperty('decidedFor', ['det-payments'])
  })
})
