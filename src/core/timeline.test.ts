import { describe, expect, it } from 'vitest'
import type { Standard } from '@/model'
import { defaultStandard } from './standard'
import { buildTimeline, stepAt, type Outcome, type Phase, type TimelineOptions } from './timeline'

const run = (latencyMs: number, outcome: Outcome = 'success', patch: Partial<Standard> = {}, options?: TimelineOptions, phase: Phase = 'load') =>
  buildTimeline(phase, { latencyMs, outcome }, { ...defaultStandard, ...patch }, options)
const brief = (...args: Parameters<typeof run>) => run(...args).map((s) => [s.atMs, s.state, s.attempt])

describe('load timeline', () => {
  it('never shows loading for a fast response, including exactly at the delay', () => {
    for (const latency of [0, 100, 300]) expect(run(latency).map((s) => s.state)).toEqual(['pending', 'filled'])
    expect(run(301).map((s) => s.state)).toEqual(['pending', 'loading', 'filled'])
    expect(stepAt(run(0), 0).state).toBe('filled')
  })

  it('shows the slow state only past the threshold', () => {
    expect(run(3000).map((s) => s.state)).not.toContain('slow')
    expect(brief(3001)).toEqual([[0, 'pending', 1], [300, 'loading', 1], [3000, 'slow', 1], [3001, 'filled', 1]])
  })

  it('treats a response at the timeout as timed out', () => {
    expect(run(9999).at(-1)!.state).toBe('filled')
    expect(run(10000, 'success', { autoRetries: 0 }).at(-1)).toMatchObject({ atMs: 10000, state: 'timeout' })
  })

  it('retries server errors and keeps the visible state across attempts', () => {
    expect(brief(1000, 'server-error', { autoRetries: 2 })).toEqual([
      [0, 'pending', 1], [300, 'loading', 1], [1000, 'loading', 2], [2000, 'loading', 3], [3000, 'error', 3],
    ])
  })

  it.each<Outcome>(['forbidden', 'partial', 'empty', 'success'])('does not retry "%s"', (outcome) => {
    expect(run(1000, outcome, { autoRetries: 3 }).every((s) => s.attempt === 1)).toBe(true)
    expect(run(1000, outcome).at(-1)!.atMs).toBe(1000)
  })

  it('times out every attempt when there is no response, whatever the latency says', () => {
    expect(brief(5, 'no-response')).toEqual([[0, 'pending', 1], [300, 'loading', 1], [3000, 'slow', 1], [10000, 'slow', 2], [20000, 'timeout', 2]])
  })

  it('shows slow during a retry when the timeout is shorter than the slow threshold', () => {
    expect(brief(0, 'no-response', { timeoutMs: 2000 })).toEqual([[0, 'pending', 1], [300, 'loading', 1], [2000, 'loading', 2], [3000, 'slow', 2], [4000, 'timeout', 2]])
    expect(run(0, 'no-response', { timeoutMs: 2000, autoRetries: 0 }).map((s) => s.state)).not.toContain('slow')
  })

  it('keeps stale data instead of a skeleton only when the standard says so', () => {
    expect(run(4000, 'success', {}, { hasStaleData: true }).map((s) => s.state)).toEqual(['pending', 'slow', 'filled'])
    expect(run(4000, 'success', { keepStaleOnRetry: false }, { hasStaleData: true }).map((s) => s.state)).toContain('loading')
  })

  it('sends nothing when offline', () => {
    expect(brief(5000, 'offline')).toEqual([[0, 'offline', 1]])
    expect(brief(5000, 'offline', {}, undefined, 'submit')).toEqual([[0, 'offline', 1]])
  })
})

describe('submit timeline', () => {
  const submit = (latencyMs: number, outcome: Outcome, patch: Partial<Standard> = {}) => brief(latencyMs, outcome, patch, undefined, 'submit')

  it('never retries a change, even with automatic retries on', () => {
    expect(submit(500, 'server-error', { autoRetries: 5 })).toEqual([[0, 'submitting', 1], [500, 'submit-error', 1]])
    expect(submit(500, 'no-response', { autoRetries: 5 })).toEqual([[0, 'submitting', 1], [10000, 'submit-timeout', 1]])
  })

  it('still passes through submitting when optimistic, then rolls back on failure', () => {
    expect(submit(500, 'server-error', { optimisticUpdates: true })).toEqual([[0, 'submitting', 1], [500, 'submit-error', 1]])
    expect(run(500, 'server-error', { optimisticUpdates: true }, undefined, 'submit').at(-1)!.note).toContain('rolled back')
  })

  it('maps a refusal to "no access" unless the answer never came', () => {
    expect(submit(500, 'forbidden').at(-1)).toEqual([500, 'unauthorized', 1])
    expect(submit(20000, 'forbidden').at(-1)).toEqual([10000, 'submit-timeout', 1])
  })
})
