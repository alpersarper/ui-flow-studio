import type { Standard, StateKind } from '@/model'

export const OUTCOMES = ['success', 'empty', 'not-found', 'server-error', 'forbidden', 'partial', 'no-response', 'offline'] as const
export type Outcome = (typeof OUTCOMES)[number]
export type Phase = 'load' | 'submit'

export interface Scenario { latencyMs: number; outcome: Outcome }

export interface TimelineStep {
  atMs: number
  /** 'pending' = the request is running and the UI has not reacted yet (nothing, or stale data). */
  state: StateKind | 'pending'
  attempt: number
  /** What happened, never what the UI does about it: that may be undecided. */
  note: string
}

export interface TimelineOptions {
  /** Earlier data is on screen (a manual retry); it is kept only when the standard says so. */
  hasStaleData?: boolean
}

/**
 * Pure and deterministic: the full sequence of states a user sees for one request.
 * The last step is where the screen settles. The player only walks this list with a clock.
 */
export function buildTimeline(phase: Phase, scenario: Scenario, s: Standard, options: TimelineOptions = {}): TimelineStep[] {
  if (scenario.outcome === 'offline') return [{ atMs: 0, state: 'offline', attempt: 1, note: 'No connection, so no request is sent' }]
  return phase === 'load' ? loadTimeline(scenario, s, options) : submitTimeline(scenario, s)
}

function loadTimeline({ latencyMs, outcome }: Scenario, s: Standard, { hasStaleData = false }: TimelineOptions): TimelineStep[] {
  const timesOut = outcome === 'no-response' || latencyMs >= s.timeoutMs
  const attemptMs = timesOut ? s.timeoutMs : latencyMs
  const retryable = timesOut || outcome === 'server-error'
  const attempts = retryable ? 1 + s.autoRetries : 1
  const endMs = attemptMs * attempts
  const keepsStale = hasStaleData && s.keepStaleOnRetry

  const steps: TimelineStep[] = [{ atMs: 0, state: 'pending', attempt: 1, note: keepsStale ? 'Request sent, earlier data stays visible' : 'Request sent, nothing shown yet' }]
  const attemptAt = (ms: number) => Math.min(attempts, Math.floor(ms / attemptMs) + 1)
  // Waiting is measured from the first request: a retry does not reset the user's patience.
  if (!keepsStale && s.loadingDelayMs < endMs && s.loadingDelayMs < s.slowAfterMs) steps.push({ atMs: s.loadingDelayMs, state: 'loading', attempt: attemptAt(s.loadingDelayMs), note: 'Loading threshold passed' })
  if (s.slowAfterMs < endMs) steps.push({ atMs: s.slowAfterMs, state: 'slow', attempt: attemptAt(s.slowAfterMs), note: 'Slow threshold passed' })
  for (let n = 2; n <= attempts; n++) {
    const atMs = attemptMs * (n - 1)
    const visible = steps.filter((x) => x.atMs <= atMs).sort((a, b) => a.atMs - b.atMs).at(-1)!
    steps.push({ atMs, state: visible.state, attempt: n, note: `${timesOut ? 'Timed out' : 'Failed'}, automatic retry ${n - 1} of ${s.autoRetries}` })
  }
  const settled: Record<Exclude<Outcome, 'offline'>, StateKind> = {
    success: 'filled', empty: 'empty', 'not-found': 'not-found', 'server-error': 'error', forbidden: 'unauthorized', partial: 'partial', 'no-response': 'timeout',
  }
  steps.push({
    atMs: endMs, attempt: attempts,
    state: timesOut ? 'timeout' : settled[outcome as Exclude<Outcome, 'offline'>],
    note: timesOut ? `No answer to ${attempts === 1 ? 'the only attempt' : `any of ${attempts} attempts`}` : 'Response received',
  })
  return steps.sort((a, b) => a.atMs - b.atMs)
}

function submitTimeline({ latencyMs, outcome }: Scenario, s: Standard): TimelineStep[] {
  const timesOut = outcome === 'no-response' || latencyMs >= s.timeoutMs
  const succeeds = !timesOut && (outcome === 'success' || outcome === 'empty')
  const start: TimelineStep = { atMs: 0, state: 'submitting', attempt: 1, note: s.optimisticUpdates ? 'Change shown immediately, request still running' : 'Change sent' }
  return [start, {
    atMs: timesOut ? s.timeoutMs : latencyMs, attempt: 1,
    state: succeeds ? 'submit-success' : timesOut ? 'submit-timeout' : outcome === 'forbidden' ? 'unauthorized' : 'submit-error',
    note: succeeds ? 'Change confirmed' : timesOut ? 'No answer in time, the change may or may not have gone through' : `Change rejected${s.optimisticUpdates ? ', rolled back' : ''}`,
  }]
}

/** The step visible at a moment in time. */
export function stepAt(timeline: TimelineStep[], ms: number): TimelineStep {
  return timeline.findLast((step) => step.atMs <= ms) ?? timeline[0]!
}
