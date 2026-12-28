import { ChevronRight, ArrowLeft, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { useProjectStore, useUiStore } from '@/store'
import { ScenarioPanel } from './ScenarioPanel'
import { Stage } from './Stage'
import { StateList } from './StateList'
import { Timeline } from './Timeline'
import { usePlayer } from './usePlayer'

export function PlayerView() {
  const project = useProjectStore((s) => s.project)
  const setView = useUiStore((s) => s.setView)
  const player = usePlayer(project)
  const [annotations, setAnnotations] = useState(false)
  const { screen, state } = player

  if (!project.screens.length) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
        <h1 className="text-lg font-semibold">Nothing to play yet</h1>
        <p className="max-w-sm text-muted">Add a screen on the board and place a few components. Then play it here to find what nobody has decided.</p>
        <button type="button" className="btn-primary" onClick={() => setView('board')}>Go to the board</button>
      </div>
    )
  }
  if (!screen) return null
  const name = (id: string) => project.screens.find((s) => s.id === id)?.name ?? 'Deleted screen'

  return (
    <div className="flex h-full min-h-0">
      <aside aria-label="Scenario" className="w-64 shrink-0 overflow-y-auto border-r border-line bg-surface">
        <ScenarioPanel player={player} />
        <StateList player={player} />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-2 border-b border-line bg-surface px-3 py-1.5">
          <button type="button" className="btn" disabled={!state.trail.length} onClick={() => player.backTo(state.trail.length - 1)}><ArrowLeft size={14} />Back</button>
          <button type="button" className="btn" onClick={player.restart}><RotateCcw size={14} />Restart</button>
          <label className="flex shrink-0 items-center gap-1.5 text-muted">
            Start from
            <select className="field w-36 py-1 text-ink" value={player.startId} onChange={(e) => player.startFrom(e.target.value)}>
              {project.screens.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </label>
          <nav aria-label="Visited screens" className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
            {state.trail.map((id, i) => (
              <span key={i} className="flex shrink-0 items-center gap-1">
                <button type="button" className="rounded px-1 text-muted underline-offset-2 hover:underline" onClick={() => player.backTo(i)}>{name(id)}</button>
                <ChevronRight size={13} className="text-muted" aria-hidden />
              </span>
            ))}
            <h1 aria-current="page" className="shrink-0 px-1 font-semibold">{screen.name}</h1>
          </nav>
          <label className="flex shrink-0 cursor-pointer items-center gap-1.5">
            <input type="checkbox" checked={annotations} onChange={(e) => setAnnotations(e.target.checked)} />Show annotations
          </label>
        </div>
        <Stage player={player} project={project} screen={screen} annotations={annotations} />
        <Timeline player={player} />
      </div>
    </div>
  )
}
