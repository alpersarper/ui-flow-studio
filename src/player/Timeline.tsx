import { Pause, Play, RotateCcw } from 'lucide-react'
import { STATE_LABELS, formatMs, stepAt, type TimelineStep } from '@/core'
import { attemptSpans, endMs } from './logic'
import type { Player } from './usePlayer'

const stateName = (s: TimelineStep['state']) => (s === 'pending' ? 'Waiting' : STATE_LABELS[s])

export function Timeline({ player }: { player: Player }) {
  const { run, state, dispatch, standard, requirements } = player
  if (!run) return null
  const end = endMs(run.timeline)
  const elapsed = Math.min(run.elapsedMs, end)
  const axis = Math.max(end, run.phase === 'load' ? standard.slowAfterMs : 0, 100) * 1.08
  const pct = (ms: number) => `${(ms / axis) * 100}%`
  const thresholds = end === 0 ? [] : [
    ...(run.phase === 'load' ? [['Loading', standard.loadingDelayMs], ['Slow', standard.slowAfterMs]] as const : []),
    ['Timeout', standard.timeoutMs] as const,
  ]
  const spans = attemptSpans(run.timeline)
  const done = run.elapsedMs >= end
  const current = stepAt(run.timeline, run.elapsedMs)
  const undecided = (s: TimelineStep['state']) => requirements.some((r) => r.kind === s && r.status === 'missing')

  // A screen with nothing to load has no time to play through.
  if (run.phase === 'load' && end === 0 && run.timeline[0]!.state === 'filled') {
    return <p className="shrink-0 border-t border-line bg-surface px-3 py-2 text-muted">This screen has nothing to load, so there is no timeline. Use an action on it to start one.</p>
  }
  const beyond = thresholds.filter(([, ms]) => ms > axis)

  return (
    <section aria-label="Timeline" className="shrink-0 border-t border-line bg-surface px-3 py-2">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button" className="btn w-20 justify-center" disabled={end === 0}
          onClick={() => (done ? player.replay() : dispatch({ type: 'play', playing: !state.playing || run.cancelled }))}
        >
          {done && end > 0 ? <><RotateCcw size={14} />Replay</> : state.playing && !run.cancelled && end > 0 ? <><Pause size={14} />Pause</> : <><Play size={14} />Play</>}
        </button>
        <div role="group" aria-label="Playback speed" className="flex rounded-md bg-sunken p-0.5">
          {[1, 2, 4].map((n) => (
            <button key={n} type="button" aria-pressed={state.speed === n} onClick={() => dispatch({ type: 'speed', speed: n })} className={`rounded px-2 py-0.5 font-medium ${state.speed === n ? 'bg-surface shadow-sm' : 'text-muted'}`}>{n}x</button>
          ))}
        </div>
        <output data-testid="elapsed" className="w-24 text-right font-mono tabular-nums">{Math.round(elapsed)} ms</output>
        <p className="min-w-0 flex-1 truncate">
          <span className="font-semibold">{run.phase === 'load' ? 'Loading the screen' : 'Sending a change'}:</span>{' '}
          <span className="text-muted">{run.cancelled ? 'Cancelled by the user' : current.note}</span>
        </p>
        {beyond.length > 0 && <p className="text-[11px] text-muted">Off the chart: {beyond.map(([n, ms]) => `${n} ${formatMs(ms)}`).join(', ')}</p>}
      </div>

      <div className="relative mt-2 pt-4">
        {thresholds.map(([name, ms]) => (ms <= axis ? (
          <div key={name} className="pointer-events-none absolute inset-y-0 border-l border-dashed border-muted" style={{ left: pct(ms) }}>
            <span className={`absolute top-0 text-[11px] whitespace-nowrap text-muted ${ms > axis * 0.85 ? 'right-1' : 'left-1'}`}>{name} {formatMs(ms)}</span>
          </div>
        ) : null))}
        {spans.map((s) => (
          <div key={s.attempt} className="relative mt-0.5 h-3.5 rounded-sm bg-sunken">
            <div className="absolute inset-y-0 rounded-sm border border-muted/60 bg-line" style={{ left: pct(s.fromMs), width: pct(s.toMs - s.fromMs) }} />
            <div className="absolute inset-y-0 rounded-sm bg-accent/60" style={{ left: pct(s.fromMs), width: pct(Math.max(0, Math.min(elapsed, s.toMs) - s.fromMs)) }} />
            {spans.length > 1 && <span className="absolute top-0 text-[10px] leading-3.5 font-semibold" style={{ left: `calc(${pct(s.fromMs)} + 4px)` }}>Attempt {s.attempt}</span>}
          </div>
        ))}
        <input
          type="range" aria-label="Scrub time" aria-valuetext={`${Math.round(elapsed)} ms`} min={0} max={end || 1} step={1} value={elapsed} disabled={end === 0}
          onChange={(e) => dispatch({ type: 'seek', ms: Number(e.target.value) })} className="mt-1 block accent-accent" style={{ width: pct(end || axis) }}
        />
      </div>

      <ol className="flex gap-1 overflow-x-auto py-1" aria-label="Steps">
        {run.timeline.map((s, i) => (
          <li key={i} className="shrink-0">
            <button
              type="button" title={s.note} aria-current={s === current ? 'step' : undefined} onClick={() => dispatch({ type: 'seek', ms: s.atMs })}
              className={`flex items-center gap-1.5 rounded-md border px-2 py-0.5 ${s === current ? 'border-accent bg-accent-soft' : 'border-line hover:bg-sunken'}`}
            >
              <span className="font-mono text-[11px] text-muted">{Math.round(s.atMs)} ms</span>
              <span className="font-medium">{stateName(s.state)}</span>
              {spans.length > 1 && <span className="text-[11px] text-muted">#{s.attempt}</span>}
              {undecided(s.state) && <span className="text-[11px] font-semibold text-undecided">undecided</span>}
            </button>
          </li>
        ))}
      </ol>
    </section>
  )
}
