import { stepAt, type Outcome, type Phase, type Requirement, type Scenario, type TimelineStep } from '@/core'
import type { Link, StateKind } from '@/model'

/** How long a confirmed change stays on screen before its link is followed. */
export const LINGER_MS = 1500

export interface Run {
  phase: Phase
  /** The clicked element of a submit. */
  elementId: string | null
  timeline: TimelineStep[]
  elapsedMs: number
  /** Earlier data is still on screen while pending. */
  stale: boolean
  cancelled: boolean
}

export interface PlayerState {
  screenId: string | null
  /** Screens visited before this one. */
  trail: string[]
  run: Run | null
  playing: boolean
  speed: number
  load: Scenario
  submit: Scenario
  /** Element waiting for a confirmation. */
  confirmId: string | null
  /** A state picked from the list, shown outside any run. */
  pinned: StateKind | null
  /** Several links are possible; the user picks. */
  choices: Link[] | null
  notice: string | null
  /** Data has been shown during this visit. */
  hadData: boolean
}

export type Action =
  | { type: 'enter'; screenId: string; trail: string[]; timeline: TimelineStep[] }
  | { type: 'run'; run: Run; notice?: string }
  | { type: 'tick'; ms: number; limitMs: number }
  | { type: 'seek'; ms: number }
  | { type: 'play'; playing: boolean }
  | { type: 'speed'; speed: number }
  | { type: 'scenario'; phase: Phase; scenario: Scenario }
  | { type: 'confirm'; elementId: string | null }
  | { type: 'pin'; state: StateKind | null }
  | { type: 'choose'; links: Link[] | null }
  | { type: 'notice'; text: string | null }
  | { type: 'cancel' }

export const initialState: PlayerState = {
  screenId: null, trail: [], run: null, playing: true, speed: 1,
  load: { latencyMs: 800, outcome: 'success' }, submit: { latencyMs: 800, outcome: 'success' },
  confirmId: null, pinned: null, choices: null, notice: null, hadData: false,
}

export const makeRun = (phase: Phase, timeline: TimelineStep[], elementId: string | null = null, stale = false): Run =>
  ({ phase, timeline, elementId, stale, elapsedMs: 0, cancelled: false })

export const endMs = (timeline: TimelineStep[]) => timeline.at(-1)?.atMs ?? 0

const SHOWS_DATA: ReadonlySet<string> = new Set(['filled', 'partial', 'empty'])

/** Remembers that data was on screen, which decides what a retry may keep. */
function withData(state: PlayerState, run: Run): PlayerState {
  const seen = run.phase === 'load' && SHOWS_DATA.has(stepAt(run.timeline, run.elapsedMs).state)
  return { ...state, run, hadData: state.hadData || seen }
}

export function reducer(state: PlayerState, action: Action): PlayerState {
  const idle = { confirmId: null, pinned: null, choices: null, notice: null }
  switch (action.type) {
    case 'enter': return withData({ ...state, ...idle, screenId: action.screenId, trail: action.trail, playing: true, hadData: false }, makeRun('load', action.timeline))
    case 'run': return withData({ ...state, ...idle, playing: true, notice: action.notice ?? null }, action.run)
    case 'tick': {
      if (!state.run || !state.playing || state.run.cancelled) return state
      return withData(state, { ...state.run, elapsedMs: Math.min(action.limitMs, state.run.elapsedMs + action.ms * state.speed) })
    }
    case 'seek': {
      if (!state.run) return state
      const elapsedMs = Math.max(0, Math.min(endMs(state.run.timeline), action.ms))
      return withData({ ...state, ...idle, playing: false }, { ...state.run, elapsedMs, cancelled: false })
    }
    case 'play': return { ...state, playing: action.playing, pinned: null }
    case 'speed': return { ...state, speed: action.speed }
    case 'scenario': return { ...state, [action.phase]: action.scenario }
    case 'confirm': return { ...state, ...idle, confirmId: action.elementId }
    case 'pin': return { ...state, ...idle, pinned: action.state, playing: action.state === null }
    case 'choose': return { ...state, choices: action.links, notice: null }
    case 'notice': return { ...state, notice: action.text, choices: null }
    case 'cancel':
      if (state.confirmId) return { ...state, confirmId: null, notice: 'Cancelled. Nothing was sent.' }
      return state.run ? { ...state, run: { ...state.run, cancelled: true }, playing: false, notice: 'The request was cancelled.' } : state
  }
}

export interface OutcomeOption { outcome: Outcome; label: string; /** Set = cannot happen here. */ reason: string | null }

const LABELS: Record<Outcome, string> = {
  success: 'Works', empty: 'Nothing there', 'not-found': 'Item is gone', 'server-error': 'Server error', forbidden: 'No access',
  partial: 'Part of it fails', 'no-response': 'Never answers', offline: 'Offline',
}

const LOAD_NEEDS: Record<Outcome, [StateKind, string] | null> = {
  success: null,
  empty: ['empty', 'No list here that could be empty'],
  'not-found': ['not-found', 'No single record here'],
  'server-error': ['error', 'Nothing here loads data'],
  forbidden: ['unauthorized', 'Nothing here can be refused'],
  partial: ['partial', 'Needs two parts that load separately'],
  'no-response': ['timeout', 'Nothing here loads data'],
  offline: ['offline', 'Nothing here needs the server'],
}

export function outcomeOptions(phase: Phase, requirements: Requirement[]): OutcomeOption[] {
  const has = (kind: StateKind) => requirements.some((r) => r.kind === kind)
  return (Object.keys(LABELS) as Outcome[]).map((outcome) => {
    const need = LOAD_NEEDS[outcome]
    let reason = need && !has(need[0]) ? need[1] : null
    if (phase === 'submit' && outcome !== 'success') {
      if (outcome === 'empty') reason = 'A change has no empty result'
      else if (outcome === 'partial') reason = 'A change succeeds or fails as a whole'
      else if (outcome === 'not-found') reason = 'Only loading a record can find it gone'
      else reason = outcome === 'forbidden' && !has('unauthorized') ? need![1] : null
    }
    return { outcome, label: LABELS[outcome], reason }
  })
}

/** The chosen scenario, with an outcome this screen cannot produce replaced by success. */
export function playable(scenario: Scenario, options: OutcomeOption[]): Scenario {
  return options.find((o) => o.outcome === scenario.outcome)?.reason ? { ...scenario, outcome: 'success' } : scenario
}

/** Where each attempt starts and ends, for one timeline lane per attempt. */
export function attemptSpans(timeline: TimelineStep[]): { attempt: number; fromMs: number; toMs: number }[] {
  const starts = [...new Set(timeline.map((s) => s.attempt))].sort((a, b) => a - b)
    .map((attempt) => ({ attempt, fromMs: Math.min(...timeline.filter((s) => s.attempt === attempt).map((s) => s.atMs)) }))
  return starts.map((s, i) => ({ ...s, toMs: starts[i + 1]?.fromMs ?? endMs(timeline) }))
}
