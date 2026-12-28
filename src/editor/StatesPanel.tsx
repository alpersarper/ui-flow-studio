import { Check, CircleHelp, Minus } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { analyzeScreen, decisionText, effectiveStandard, STATE_LABELS, standardText, type Requirement } from '@/core'
import type { Screen, Standard, StateDecision, StateKind } from '@/model'
import { useProjectStore } from '@/store'
import { TimingPanel } from './TimingPanel'

interface Props {
  screen: Screen
  previewState: StateKind
  onPreview(state: StateKind): void
}

export function StatesPanel({ screen, previewState, onPreview }: Props) {
  const catalog = useProjectStore((s) => s.project.catalog)
  const projectStandard = useProjectStore((s) => s.project.standard)
  const standard = effectiveStandard(projectStandard, screen)
  const requirements = analyzeScreen(screen, catalog)
  const missing = requirements.filter((r) => r.status === 'missing').length
  const fresh = useFresh(requirements)

  return (
    <div className="space-y-3 p-3">
      {requirements.length === 0 ? (
        <p className="text-muted">Place a component on the screen. The states you have to decide will appear here.</p>
      ) : (
        <>
          <div className="space-y-2">
            <p role="status" data-testid="state-count" className={`text-base font-semibold ${missing ? 'text-undecided' : 'text-decided'}`}>
              {missing ? `${missing} of ${requirements.length} states undecided` : `All ${requirements.length} states decided`}
            </p>
            {missing > 0 && (
              <button type="button" className="btn w-full justify-center" onClick={() => useProjectStore.getState().acceptStandard(screen.id)}>
                {missing === 1 ? 'Use standard for the 1 undecided' : `Use standard for all ${missing} undecided`}
              </button>
            )}
          </div>
          <ul className="space-y-2">
            {undecidedFirst(requirements).map((r) => (
              <StateCard
                key={r.kind} screenId={screen.id} requirement={r} decision={r.decision} standard={standard}
                selected={previewState === r.kind} fresh={fresh.has(r.kind)} onPreview={() => onPreview(r.kind)}
              />
            ))}
          </ul>
        </>
      )}
      <TimingPanel screen={screen} />
    </div>
  )
}

const undecidedFirst = (all: Requirement[]) => all.toSorted((a, b) => Number(b.status === 'missing') - Number(a.status === 'missing'))

/** States that appeared since the panel opened, so a newly placed component's consequences stand out. */
function useFresh(requirements: Requirement[]) {
  const [initial] = useState(() => new Set(requirements.map((r) => r.kind)))
  for (const kind of initial) if (!requirements.some((r) => r.kind === kind)) initial.delete(kind)
  return new Set(requirements.filter((r) => !initial.has(r.kind) && r.status === 'missing').map((r) => r.kind))
}

const BADGE = {
  missing: { text: 'Undecided', icon: CircleHelp, className: 'border-dashed border-undecided text-undecided bg-undecided-soft' },
  standard: { text: 'Standard', icon: Check, className: 'border-line text-decided' },
  custom: { text: 'Custom', icon: Check, className: 'border-line text-decided' },
  skipped: { text: 'Not needed', icon: Minus, className: 'border-line text-skipped' },
}

interface CardProps {
  screenId: string
  requirement: Requirement
  decision: StateDecision | undefined
  standard: Standard
  selected: boolean
  fresh: boolean
  onPreview(): void
}

function StateCard({ screenId, requirement: { kind, reason, status }, decision, standard, selected, fresh, onPreview }: CardProps) {
  const setDecision = useProjectStore((s) => s.setDecision)
  const [changing, setChanging] = useState(false)
  const [form, setForm] = useState<'custom' | 'skipped' | null>(null)
  const [text, setText] = useState('')
  const ref = useRef<HTMLLIElement>(null)
  const badge = BADGE[status]
  const label = STATE_LABELS[kind]
  const open = status === 'missing' || changing

  // A state chosen on the board may be below the fold. Filled is the default, so it must not scroll the list away.
  useEffect(() => { if (selected && kind !== 'filled') ref.current?.scrollIntoView({ block: 'nearest' }) }, [selected, kind])

  const decide = (next: StateDecision | null) => {
    setDecision(screenId, kind, next)
    setChanging(false)
    setForm(null)
    setText('')
  }
  const openForm = (next: 'custom' | 'skipped') => {
    setText(decision?.status === 'custom' && next === 'custom' ? decision.description : decision?.status === 'skipped' && next === 'skipped' ? decision.reason : '')
    setForm(next)
    onPreview()
  }

  return (
    <li ref={ref} data-testid={`state-${kind}`} data-status={status} className={`rounded-lg border p-2.5 ${selected ? 'border-accent ring-1 ring-accent' : status === 'missing' ? 'border-undecided' : 'border-line'}`}>
      <button type="button" aria-pressed={selected} onClick={onPreview} className="block w-full text-left">
        <span className="flex items-center gap-2">
          <span className={`font-semibold ${status === 'skipped' ? 'line-through' : ''}`}>{label}</span>
          {fresh && <span className="text-xs font-medium text-accent">New</span>}
          <span className={`ml-auto inline-flex items-center gap-1 rounded-full border px-2 text-xs font-medium ${badge.className}`}><badge.icon size={12} aria-hidden />{badge.text}</span>
        </span>
        <span className="mt-0.5 block text-xs text-muted">{reason}</span>
      </button>

      {decision && <p className="mt-2 break-words">{decisionText(kind, decision, standard)}</p>}
      {decision && !changing && (
        <div className="mt-2 flex gap-1.5">
          <button type="button" className="btn h-7 text-xs" aria-label={`Change ${label}`} onClick={() => setChanging(true)}>Change</button>
          {/* The drawn screen already decides the happy path, so there is nothing to reopen. */}
          {kind !== 'filled' && <button type="button" className="btn h-7 text-xs" aria-label={`Reopen ${label}`} onClick={() => decide(null)}>Reopen</button>}
        </div>
      )}

      {open && !form && (
        <>
          {status !== 'standard' && <p className="mt-2 rounded-md bg-sunken p-2 text-xs"><span className="font-semibold">Standard: </span>{standardText(kind, standard)}</p>}
          <div className="mt-2 flex flex-wrap gap-1.5">
            {status !== 'standard' && <button type="button" className="btn h-7 px-2 text-xs" aria-label={`Use standard for ${label}`} onClick={() => decide({ status: 'standard' })}>Use standard</button>}
            <button type="button" className="btn h-7 px-2 text-xs" aria-label={`Write our own for ${label}`} onClick={() => openForm('custom')}>Write our own</button>
            <button type="button" className="btn h-7 px-2 text-xs" aria-label={`${label} is not needed`} onClick={() => openForm('skipped')}>Not needed</button>
            {changing && <button type="button" className="btn h-7 px-2 text-xs" onClick={() => setChanging(false)}>Cancel</button>}
          </div>
        </>
      )}

      {open && form && (
        <form
          className="mt-2 space-y-1.5"
          onSubmit={(e) => {
            e.preventDefault()
            if (text.trim()) decide(form === 'custom' ? { status: 'custom', description: text.trim() } : { status: 'skipped', reason: text.trim() })
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setForm(null)
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) e.currentTarget.requestSubmit()
          }}
        >
          <label className="block text-xs font-semibold">
            {form === 'custom' ? 'What happens instead' : 'Why it is not needed (required)'}
            <textarea autoFocus required rows={3} className="field mt-1 text-sm font-normal" value={text} onChange={(e) => setText(e.target.value)} />
          </label>
          <div className="flex gap-1.5">
            <button type="submit" className="btn-primary h-7 text-xs" disabled={!text.trim()}>Save</button>
            <button type="button" className="btn h-7 text-xs" onClick={() => setForm(null)}>Cancel</button>
          </div>
        </form>
      )}
    </li>
  )
}
