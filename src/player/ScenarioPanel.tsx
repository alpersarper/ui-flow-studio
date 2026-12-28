import type { Phase } from '@/core'
import { CommitInput } from '@/ui/CommitField'
import { outcomeOptions, playable } from './logic'
import type { Player } from './usePlayer'

const PRESETS = [['Instant', 100], ['Normal', 800], ['Slow', 5000]] as const

function Scenario({ player, phase, title, unused }: { player: Player; phase: Phase; title: string; unused: string | null }) {
  const scenario = player.state[phase]
  const options = outcomeOptions(phase, player.requirements)
  const effective = playable(scenario, options).outcome
  const set = (patch: Partial<typeof scenario>) => player.setScenario(phase, { ...scenario, ...patch })
  // No controls at all, so it cannot be mistaken for something to set.
  if (unused) {
    return (
      <p className="border-b border-line bg-sunken px-3 py-2 text-xs text-muted">
        <span className="block font-medium">{title}: not used here</span>{unused}
      </p>
    )
  }
  return (
    <fieldset className="border-b border-line p-3">
      <legend className="float-left mb-2 w-full font-semibold">{title}</legend>
      <div className="clear-both flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-1" role="group" aria-label={`${title}: latency`}>
          {PRESETS.map(([name, ms]) => (
            <button key={name} type="button" aria-pressed={scenario.latencyMs === ms} title={`${ms} ms`} className={`btn h-7 px-2 ${scenario.latencyMs === ms ? 'border-accent bg-accent-soft' : ''}`} onClick={() => set({ latencyMs: ms })}>{name}</button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-muted">
          Latency
          <CommitInput
            className="field w-24 py-1 font-mono" inputMode="numeric" aria-label={`${title}: latency in ms`} value={String(scenario.latencyMs)}
            onCommit={(v) => { const ms = Math.round(Number(v)); if (v.trim() && ms >= 0) set({ latencyMs: ms }) }}
          />
          ms
        </label>
        <div role="radiogroup" aria-label={`${title}: outcome`} className="flex flex-col">
          {options.map((o) => (
            <label key={o.outcome} className={`flex gap-2 rounded px-1 py-0.5 ${o.reason ? 'text-muted' : 'cursor-pointer hover:bg-sunken'}`}>
              <input type="radio" className="mt-1 self-start" name={`outcome-${phase}`} checked={effective === o.outcome} disabled={!!o.reason} onChange={() => set({ outcome: o.outcome })} />
              <span>{o.label}{o.reason && <span className="block text-xs">{o.reason}</span>}</span>
            </label>
          ))}
        </div>
      </div>
    </fieldset>
  )
}

export function ScenarioPanel({ player }: { player: Player }) {
  const has = (kind: string) => player.requirements.some((r) => r.kind === kind)
  return (
    <>
      <Scenario player={player} phase="load" title="When the screen loads" unused={has('loading') ? null : 'This screen loads nothing.'} />
      <Scenario player={player} phase="submit" title="When a change is sent" unused={has('submitting') ? null : 'Nothing on this screen sends a change.'} />
    </>
  )
}
