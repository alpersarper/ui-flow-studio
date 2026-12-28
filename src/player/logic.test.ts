import { describe, expect, it } from 'vitest'
import { analyzeScreen, buildTimeline, defaultStandard } from '@/core'
import { defaultCatalog, type Screen } from '@/model'
import { attemptSpans, initialState, makeRun, outcomeOptions, playable, reducer } from './logic'

const screen = (...componentIds: string[]): Screen => ({
  id: 's', name: 'S', purpose: '', position: { x: 0, y: 0 }, size: { width: 800, height: 600 }, decisions: {},
  elements: componentIds.map((componentId, i) => ({
    kind: 'component', id: `e${i}`, componentId, label: componentId, rect: { x: 0, y: 0, width: 10, height: 10 }, intent: 'new', note: '',
  })),
})
const reasons = (phase: 'load' | 'submit', ...ids: string[]) =>
  Object.fromEntries(outcomeOptions(phase, analyzeScreen(screen(...ids), defaultCatalog)).map((o) => [o.outcome, o.reason === null]))

describe('outcomeOptions', () => {
  it('offers only what the screen can produce', () => {
    expect(reasons('load', 'detail-card')).toMatchObject({ success: true, empty: false, partial: false, 'server-error': true, 'no-response': true })
    expect(reasons('load', 'data-table', 'stat-tile')).toMatchObject({ empty: true, partial: true })
    expect(reasons('submit', 'form')).toMatchObject({ success: true, empty: false, 'server-error': true, forbidden: true, offline: true })
  })
  it('falls back to success for an outcome from another screen', () => {
    const options = outcomeOptions('load', analyzeScreen(screen('detail-card'), defaultCatalog))
    expect(playable({ latencyMs: 5, outcome: 'empty' }, options)).toEqual({ latencyMs: 5, outcome: 'success' })
  })
})

describe('attemptSpans', () => {
  it('gives one span per attempt', () => {
    const timeline = buildTimeline('load', { latencyMs: 100, outcome: 'no-response' }, defaultStandard)
    expect(attemptSpans(timeline)).toEqual([{ attempt: 1, fromMs: 0, toMs: 10000 }, { attempt: 2, fromMs: 10000, toMs: 20000 }])
  })
})

describe('reducer', () => {
  const timeline = buildTimeline('load', { latencyMs: 800, outcome: 'success' }, defaultStandard)
  const entered = reducer(initialState, { type: 'enter', screenId: 's', trail: [], timeline })

  it('advances by speed, stops at the limit and remembers that data was shown', () => {
    const fast = reducer(entered, { type: 'speed', speed: 4 })
    const half = reducer(fast, { type: 'tick', ms: 100, limitMs: 800 })
    expect(half.run?.elapsedMs).toBe(400)
    expect(half.hadData).toBe(false)
    const done = reducer(half, { type: 'tick', ms: 500, limitMs: 800 })
    expect(done.run?.elapsedMs).toBe(800)
    expect(done.hadData).toBe(true)
  })
  it('does not move while paused, pinned or cancelled', () => {
    for (const action of [{ type: 'play', playing: false }, { type: 'pin', state: 'error' }, { type: 'cancel' }] as const) {
      const stopped = reducer(entered, action)
      expect(reducer(stopped, { type: 'tick', ms: 100, limitMs: 800 }).run?.elapsedMs).toBe(0)
    }
  })
  it('cancels a pending confirmation without touching the run', () => {
    const asked = reducer(entered, { type: 'confirm', elementId: 'e0' })
    const next = reducer(asked, { type: 'cancel' })
    expect(next.confirmId).toBeNull()
    expect(next.run?.cancelled).toBe(false)
  })
  it('seeks within the run and pauses', () => {
    const sought = reducer(reducer(entered, { type: 'run', run: makeRun('load', timeline) }), { type: 'seek', ms: 9999 })
    expect(sought.run?.elapsedMs).toBe(800)
    expect(sought.playing).toBe(false)
  })
})

describe('item is gone', () => {
  it('is offered only when loading a single record', () => {
    expect(reasons('load', 'detail-card')['not-found']).toBe(true)
    expect(reasons('load', 'data-table')['not-found']).toBe(false)
    expect(reasons('submit', 'detail-card', 'form')['not-found']).toBe(false)
  })
})
