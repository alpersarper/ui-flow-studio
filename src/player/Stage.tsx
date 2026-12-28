import { ArrowRight } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { effectiveTraits, liveComponents } from '@/core'
import type { Link, Project, Screen } from '@/model'
import { ScreenPreview } from '@/preview'
import type { Player } from './usePlayer'
import { Verdict } from './Verdict'

/** A change concerns only the clicked element, so the other actions on screen stay at rest. */
function focusOn(screen: Screen, catalog: Project['catalog'], elementId: string | null): Screen {
  if (!elementId) return screen
  return {
    ...screen,
    elements: screen.elements.map((e) => (e.kind === 'component' && e.id !== elementId
      ? { ...e, traits: effectiveTraits(e, catalog).filter((t) => t !== 'mutates' && t !== 'destructive') }
      : e)),
  }
}

/** Portrait screens narrower than this when fitted whole are shown at this width and scroll. */
const MIN_PORTRAIT_WIDTH = 390

function useFit(ratio: number) {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => {
      const { width: w, height: h } = entry!.contentRect
      const whole = Math.min(w, h * ratio)
      setWidth(Math.max(0, Math.floor(ratio < 1 ? Math.min(w, Math.max(whole, MIN_PORTRAIT_WIDTH)) : whole)))
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [ratio])
  return { ref, width }
}

export function Stage({ player, project, screen, annotations }: { player: Player; project: Project; screen: Screen; annotations: boolean }) {
  const { state, current, dispatch, standard, run } = player
  const { ref, width } = useFit(screen.size.width / screen.size.height)
  const focusId = state.pinned ? null : (state.confirmId ?? (run?.phase === 'submit' ? run.elementId : null))
  const shown = useMemo(() => focusOn(screen, project.catalog, focusId), [screen, project.catalog, focusId])
  const requirement = player.requirements.find((r) => r.kind === current)
  const undecided = requirement?.status === 'missing'
  const name = (id: string) => project.screens.find((s) => s.id === id)?.name ?? 'Missing screen'
  const linkButton = (l: Link) => (
    <button key={l.id} type="button" className="btn max-w-full" onClick={() => player.follow([l])}>
      <ArrowRight size={14} />
      <span className="truncate">{name(l.targetScreenId)}{l.condition && <span className="font-normal text-muted"> when {l.condition}</span>}</span>
    </button>
  )
  // The list to go back to: a linked screen, either way round, that shows a collection.
  const listId = project.links
    .flatMap((l) => (l.sourceScreenId === screen.id ? [l.targetScreenId] : l.targetScreenId === screen.id ? [l.sourceScreenId] : []))
    .find((id) => project.screens.some((s) => s.id === id && s.id !== screen.id && liveComponents(s).some((e) => effectiveTraits(e, project.catalog).includes('collection'))))
  // Walking the list shows the general case; a run knows which change was refused and what had loaded.
  const sentId = !state.pinned && run?.phase === 'submit' ? (run.elementId ?? undefined) : undefined
  const dismissable = state.confirmId || state.pinned === 'confirm' || state.pinned === 'unsaved-changes' || standard.allowCancel
  // Data from the previous attempt stays up while a retry is pending.
  const drawn = current === 'pending' && run?.stale ? 'filled' : current

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2 p-3">
      {state.pinned && (
        <p className="flex items-center gap-3 rounded-md border border-line bg-surface px-3 py-1.5">
          <span className="min-w-0 flex-1">Still view of one state. This is not part of a timed run.</span>
          <button type="button" className="btn h-7" onClick={() => dispatch({ type: 'pin', state: null })}>Back to the run</button>
        </p>
      )}
      <div ref={ref} className="flex min-h-0 flex-1 overflow-x-hidden overflow-y-auto">
        <div data-testid="stage" data-state={current} data-undecided={undecided} className={`m-auto shrink-0 rounded-lg border-[3px] p-0.5 ${undecided ? 'border-dashed border-undecided' : 'border-transparent'}`}>
          <div className="overflow-hidden rounded shadow-md">
            <ScreenPreview
              screen={shown} catalog={project.catalog} state={drawn} slowMessage={standard.slowMessage} width={Math.max(0, width - 10)} showAnnotations={annotations}
              onElementClick={player.click} onRetry={player.retry}
              onCancel={dismissable ? () => dispatch(state.pinned ? { type: 'pin', state: null } : { type: 'cancel' }) : undefined}
              onBack={listId ? () => player.follow([{ id: 'back', sourceScreenId: screen.id, sourceElementId: null, targetScreenId: listId, condition: '' }]) : undefined}
              sentId={sentId} optimistic={standard.optimisticUpdates} hasData={!!state.pinned || state.hadData}
            />
          </div>
        </div>
      </div>

      {state.confirmId && (
        <div className="flex items-center justify-center gap-2">
          <span className="font-medium">Waiting for confirmation</span>
          <button type="button" className="btn-primary" onClick={() => player.click(state.confirmId!)}>Confirm</button>
          <button type="button" className="btn" onClick={() => dispatch({ type: 'cancel' })}>Cancel</button>
        </div>
      )}
      {state.choices && (
        <div role="group" aria-label="Where to go" className="flex flex-wrap items-center justify-center gap-2">
          <span className="font-medium">It depends. Which one?</span>
          {state.choices.map(linkButton)}
        </div>
      )}
      {player.wholeScreenLinks.length > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          <span className="text-muted">The screen itself can lead to</span>
          {player.wholeScreenLinks.map(linkButton)}
        </div>
      )}
      <p aria-live="polite" className="min-h-5 text-center font-medium">{state.notice}</p>
      <div className={`min-h-14 rounded-md border px-3 py-2 ${undecided ? 'border-undecided bg-undecided-soft' : 'border-line bg-surface'}`}>
        <Verdict player={player} requirement={requirement} />
      </div>
    </div>
  )
}
