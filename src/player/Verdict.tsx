import { STATE_LABELS, decisionText, type Requirement } from '@/core'
import { openEditor } from '@/editor/focus'
import { useProjectStore } from '@/store'
import type { Player } from './usePlayer'

/** What the team has said about the state on screen, or that nobody has. */
export function Verdict({ player, requirement }: { player: Player; requirement: Requirement | undefined }) {
  const setDecision = useProjectStore((s) => s.setDecision)
  const { screen, standard } = player
  if (!screen) return null
  if (!requirement) return <p className="text-muted">{player.current === 'pending' ? 'Waiting. The screen has not reacted yet.' : 'No decision is needed for this state.'}</p>
  const name = STATE_LABELS[requirement.kind]

  if (requirement.status === 'missing') {
    return (
      <div role="status" className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <div className="min-w-0 flex-1 basis-64">
          <p className="font-semibold text-undecided">
            {requirement.previous ? 'This needs a second look' : 'Nobody has decided what happens here'}: {name} on {screen.name}
          </p>
          <p className="text-muted">{requirement.reason}</p>
          {requirement.previous && <p className="line-clamp-3">Earlier decision: {decisionText(requirement.kind, requirement.previous, standard)}</p>}
        </div>
        <button type="button" className="btn-primary" onClick={() => openEditor(screen.id, requirement.kind)}>Decide now</button>
        <button type="button" className="btn" onClick={() => setDecision(screen.id, requirement.kind, { status: 'standard' })}>Use standard</button>
      </div>
    )
  }
  const decision = requirement.decision
  if (!decision) return null
  const text = decisionText(requirement.kind, decision, standard)
  if (decision.status === 'standard') {
    return (
      <p className="text-muted">
        <span className="font-medium text-ink">{name}, team standard:</span> {text}
      </p>
    )
  }
  // The preview cannot draw a written rule, so the rule has to be the louder of the two.
  return (
    <div className="max-h-32 overflow-y-auto">
      <p className="font-medium">
        {name}, {decision.status === 'skipped' ? 'skipped' : 'custom decision'}: the drawing above is generic, {decision.status === 'skipped' ? 'and this is why nothing was designed' : 'your written rule is what counts'}.
      </p>
      <p className="mt-0.5 border-l-4 border-ink pl-2 text-base">{text}</p>
    </div>
  )
}
