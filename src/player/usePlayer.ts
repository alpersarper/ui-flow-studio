import { useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { analyzeScreen, buildTimeline, effectiveStandard, effectiveTraits, liveComponents, stepAt, type Phase, type Scenario, type TimelineStep } from '@/core'
import type { Link, Project, Screen, StateKind } from '@/model'
import { LINGER_MS, endMs, initialState, makeRun, outcomeOptions, playable, reducer, type PlayerState } from './logic'

/** Survives leaving the view, so "Decide now" brings you back to the same spot. */
let remembered: Pick<PlayerState, 'screenId' | 'trail' | 'load' | 'submit' | 'speed'> | null = null
/** Where playing starts, when the user picked something other than the project's start screen. */
let rememberedStart: string | null = null

const STATIC: TimelineStep[] = [{ atMs: 0, state: 'filled', attempt: 1, note: 'Nothing to load' }]

function loadTimeline(project: Project, screen: Screen, scenario: Scenario, hasStaleData = false): TimelineStep[] {
  const requirements = analyzeScreen(screen, project.catalog)
  if (!requirements.some((r) => r.kind === 'loading')) return STATIC
  return buildTimeline('load', playable(scenario, outcomeOptions('load', requirements)), effectiveStandard(project.standard, screen), { hasStaleData })
}

export function usePlayer(project: Project) {
  const [state, dispatch] = useReducer(reducer, initialState, (s) => ({ ...s, ...remembered, screenId: null }))
  const screen = project.screens.find((s) => s.id === state.screenId)

  const enter = (screenId: string, trail: string[], load = state.load) => {
    const target = project.screens.find((s) => s.id === screenId)
    if (target) dispatch({ type: 'enter', screenId, trail, timeline: loadTimeline(project, target, load) })
  }
  const [from, setFrom] = useState(rememberedStart)
  const startId = [from, project.startScreenId].find((id) => project.screens.some((s) => s.id === id)) ?? project.screens[0]?.id

  // First visit, and the current screen being deleted or the project replaced.
  useEffect(() => {
    if (screen) return
    const back = project.screens.find((s) => s.id === remembered?.screenId)
    if (back) enter(back.id, remembered!.trail.filter((id) => project.screens.some((s) => s.id === id)))
    else if (startId) enter(startId, [])
  }, [screen, startId])

  useEffect(() => {
    if (!state.screenId) return
    const { screenId, trail, load, submit, speed } = state
    remembered = { screenId, trail, load, submit, speed }
  }, [state])

  const standard = screen ? effectiveStandard(project.standard, screen) : project.standard
  const requirements = useMemo(() => (screen ? analyzeScreen(screen, project.catalog) : []), [screen, project.catalog])
  const elementLinks = (elementId: string | null): Link[] =>
    project.links.filter((l) => l.sourceScreenId === screen?.id && l.sourceElementId === elementId && project.screens.some((s) => s.id === l.targetScreenId))

  const run = state.run
  const step = run ? stepAt(run.timeline, run.elapsedMs) : undefined
  const lingers = run?.phase === 'submit' && run.timeline.at(-1)!.state === 'submit-success' && elementLinks(run.elementId).length > 0
  const limitMs = run ? endMs(run.timeline) + (lingers ? LINGER_MS : 0) : 0
  const ticking = !!run && state.playing && !run.cancelled && run.elapsedMs < limitMs

  useEffect(() => {
    if (!ticking) return
    let frame = 0
    let last = performance.now()
    const tick = (now: number) => {
      dispatch({ type: 'tick', ms: Math.min(250, Math.max(0, now - last)), limitMs })
      last = now
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [ticking, limitMs])

  const follow = (links: Link[]) => {
    if (links.length > 1) dispatch({ type: 'choose', links })
    else if (links[0] && screen) enter(links[0].targetScreenId, [...state.trail, screen.id])
  }

  // A confirmed change follows its link, once, after it has been visible for a moment.
  const followed = useRef<unknown>(null)
  useEffect(() => {
    if (!lingers || run!.elapsedMs < limitMs || followed.current === run!.timeline) return
    followed.current = run!.timeline
    follow(elementLinks(run!.elementId))
  }, [lingers, run, limitMs])

  const inFlight = run?.phase === 'submit' && run.elapsedMs < endMs(run.timeline)

  const send = (elementId: string) => {
    const scenario = playable(state.submit, outcomeOptions('submit', requirements))
    dispatch({
      type: 'run', run: makeRun('submit', buildTimeline('submit', scenario, standard), elementId),
      notice: inFlight ? 'Sent a second time while the first was still running. The standard does not lock the button.' : undefined,
    })
  }

  const click = (elementId: string) => {
    const element = screen && liveComponents(screen).find((e) => e.id === elementId)
    if (!element) return
    const traits = effectiveTraits(element, project.catalog)
    if (traits.includes('mutates') && inFlight && standard.lockWhileSubmitting) return dispatch({ type: 'notice', text: 'Locked until the request settles, so the second click is ignored.' })
    if (traits.includes('destructive') && state.confirmId !== elementId) return dispatch({ type: 'confirm', elementId })
    if (traits.includes('mutates')) return send(elementId)
    const links = elementLinks(elementId)
    if (links.length) follow(links)
    else dispatch({ type: 'notice', text: `Nothing is connected to "${element.label}".` })
    if (state.confirmId && !links.length) dispatch({ type: 'confirm', elementId: null })
  }

  const replay = (load = state.load, hasStaleData = false) => {
    if (!screen) return
    dispatch({ type: 'run', run: makeRun('load', loadTimeline(project, screen, load, hasStaleData), null, hasStaleData && standard.keepStaleOnRetry) })
  }

  return {
    state, dispatch, screen, standard, requirements, run, step, limitMs,
    click,
    follow,
    replay: () => replay(),
    retry: () => replay(state.load, state.hadData),
    setScenario: (phase: Phase, scenario: Scenario) => {
      dispatch({ type: 'scenario', phase, scenario })
      replay(phase === 'load' ? scenario : state.load)
    },
    restart: () => startId && enter(startId, []),
    startId,
    /** Plays from another screen without changing the project. */
    startFrom: (id: string) => {
      rememberedStart = id
      setFrom(id)
      enter(id, [])
    },
    /** Goes back to the n-th screen of the trail. */
    backTo: (index: number) => {
      const id = state.trail[index]
      if (id) enter(id, state.trail.slice(0, index))
    },
    wholeScreenLinks: elementLinks(null),
    /** The state on screen right now; 'pending' before anything has reacted. */
    current: (state.pinned ?? (state.confirmId ? 'confirm' : run?.cancelled ? 'pending' : (step?.state ?? 'filled'))) as StateKind | 'pending',
  }
}

export type Player = ReturnType<typeof usePlayer>
