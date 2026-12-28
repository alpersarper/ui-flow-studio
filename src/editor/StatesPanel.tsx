import { Check, CircleHelp, Minus } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { analyzeScreen, decisionText, effectiveStandard, STATE_LABELS, standardText, type Requirement } from '@/core'
import type { Screen, Standard, StateDecision, StateKind } from '@/model'
import { useProjectStore } from '@/store'
import { clearDraft, useDrafts, writeDraft, type DraftForm } from './drafts'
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
  const ordered = undecidedFirst(requirements)
  const missing = requirements.filter((r) => r.status === 'missing').length
  const again = requirements.filter((r) => r.previous).length
  /** What the bulk button will really decide: it never replaces a written decision. */
  const bulk = missing - again
  const fresh = useFresh(requirements)

  // Deciding removes the button that had focus; move on to the next open question.
  const rootRef = useRef<HTMLDivElement>(null)
  const [target, setTarget] = useState<string | null>(null)
  useEffect(() => {
    if (!target) return
    rootRef.current?.querySelector<HTMLElement>(target)?.focus()
    setTarget(null)
  }, [target])
  const titleOf = (kind: StateKind) => `[data-testid="state-${kind}"] [data-title]`
  const moveOn = (from: StateKind) => {
    const open = ordered.filter((r) => r.status === 'missing')
    const next = open[open.findIndex((r) => r.kind === from) + 1] ?? open.find((r) => r.kind !== from)
    setTarget(next ? titleOf(next.kind) : '[data-testid="state-count"]')
  }
  const acceptAll = () => {
    useProjectStore.getState().acceptStandard(screen.id)
    const left = ordered.find((r) => r.previous)
    setTarget(left ? titleOf(left.kind) : '[data-testid="state-count"]')
  }

  return (
    <div ref={rootRef} className="space-y-3 p-3">
      {requirements.length === 0 ? (
        <p className="text-muted">Place a component on the screen. The states you have to decide will appear here.</p>
      ) : (
        <>
          <div className="space-y-2">
            <p role="status" tabIndex={-1} data-testid="state-count" className={`text-base font-semibold ${missing ? 'text-undecided' : 'text-decided'}`}>
              {missing ? `${missing} of ${requirements.length} states undecided` : `All ${requirements.length} states decided`}
            </p>
            {bulk > 0 && (
              <button type="button" className="btn w-full justify-center" onClick={acceptAll}>
                {bulk === 1 ? 'Use standard for the 1 undecided' : `Use standard for all ${bulk} undecided`}
              </button>
            )}
            {again > 0 && <p className="text-xs">{again === 1 ? '1 earlier decision needs' : `${again} earlier decisions need`} a second look. Check {again === 1 ? 'it' : 'them'} one by one.</p>}
          </div>
          <ul className="space-y-2">
            {ordered.map((r) => (
              <StateCard
                key={r.kind} screenId={screen.id} requirement={r} standard={standard} selected={previewState === r.kind} fresh={fresh.has(r.kind)}
                onPreview={() => onPreview(r.kind)} onDecided={() => moveOn(r.kind)}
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

const writtenText = (d: StateDecision | undefined, form: DraftForm) =>
  (form === 'custom' && d?.status === 'custom' ? d.description : form === 'skipped' && d?.status === 'skipped' ? d.reason : '')

const decisionOf = (form: DraftForm, text: string): StateDecision => (form === 'custom' ? { status: 'custom', description: text } : { status: 'skipped', reason: text })

interface CardProps {
  screenId: string
  requirement: Requirement
  standard: Standard
  selected: boolean
  fresh: boolean
  onPreview(): void
  onDecided(): void
}

function StateCard({ screenId, requirement: { kind, reason, status, decision, previous }, standard, selected, fresh, onPreview, onDecided }: CardProps) {
  const setDecision = useProjectStore((s) => s.setDecision)
  const draftKey = useProjectStore((s) => `${s.project.id}|${screenId}|${kind}`)
  const draft = useDrafts((all) => all[draftKey])
  const [changing, setChanging] = useState(false)
  const [form, setForm] = useState<DraftForm | null>(null)
  const ref = useRef<HTMLLIElement>(null)
  const badge = BADGE[status]
  const label = STATE_LABELS[kind]
  const open = status === 'missing' || changing
  /** The earlier words: of the current decision, or of the one a new element reopened. */
  const earlier = decision ?? previous
  const text = form ? (draft?.[form] ?? writtenText(earlier, form)) : ''
  const hasDraft = !!(draft?.custom?.trim() || draft?.skipped?.trim())

  // A state chosen on the board may be below the fold. Filled is the default, so it must not scroll the list away.
  useEffect(() => { if (selected && kind !== 'filled') ref.current?.scrollIntoView({ block: 'nearest' }) }, [selected, kind])

  /** A control inside this card to focus once it exists. */
  const focusNext = useRef<string | null>(null)
  useEffect(() => {
    if (!focusNext.current) return
    ref.current?.querySelector<HTMLElement>(focusNext.current)?.focus()
    focusNext.current = null
  })

  const decide = (next: StateDecision) => {
    setDecision(screenId, kind, next)
    setChanging(false)
    setForm(null)
    onDecided()
  }
  const reopen = () => {
    setDecision(screenId, kind, null)
    focusNext.current = '[data-title]'
  }
  const openForm = (next: DraftForm) => {
    setForm(next)
    onPreview()
  }
  /** The draft stays unless it is discarded. */
  const closeForm = () => {
    focusNext.current = `[data-trigger="${form}"]`
    setForm(null)
  }

  return (
    <li ref={ref} data-testid={`state-${kind}`} data-status={status} className={`rounded-lg border p-2.5 ${selected ? 'border-accent ring-1 ring-accent' : status === 'missing' ? 'border-undecided' : 'border-line'}`}>
      <button type="button" data-title aria-pressed={selected} onClick={onPreview} className="block w-full text-left">
        <span className="flex items-center gap-2">
          <span className={`font-semibold ${status === 'skipped' ? 'line-through' : ''}`}>{label}</span>
          {fresh && !previous && <span className="text-xs font-medium text-accent">New</span>}
          {hasDraft && <span className="text-xs font-medium text-change">Unsaved draft</span>}
          <span className={`ml-auto inline-flex items-center gap-1 rounded-full border px-2 text-xs font-medium ${badge.className}`}><badge.icon size={12} aria-hidden />{badge.text}</span>
        </span>
        <span className="mt-0.5 block text-xs text-muted">{reason}</span>
      </button>

      {decision && <p className="mt-2 break-words">{decisionText(kind, decision, standard)}</p>}
      {decision && !changing && (
        <div className="mt-2 flex gap-1.5">
          <button type="button" data-change className="btn h-7 text-xs" aria-label={`Change ${label}`} onClick={() => { focusNext.current = '[data-trigger="custom"]'; setChanging(true) }}>Change</button>
          {/* The drawn screen already decides the happy path, so there is nothing to reopen. */}
          {kind !== 'filled' && <button type="button" className="btn h-7 text-xs" aria-label={`Reopen ${label}`} onClick={reopen}>Reopen</button>}
        </div>
      )}

      {previous && (
        <div className="mt-2 rounded-md border border-dashed border-line p-2 text-xs">
          <p className="font-semibold">Decided before the new element was added{previous.status === 'skipped' ? ', as not needed' : ''}:</p>
          <p className="mt-0.5 break-words">{decisionText(kind, previous, standard)}</p>
        </div>
      )}

      {open && !form && (
        <>
          {status !== 'standard' && <p className="mt-2 rounded-md bg-sunken p-2 text-xs"><span className="font-semibold">Standard: </span>{standardText(kind, standard)}</p>}
          <div className="mt-2 flex flex-wrap gap-1.5">
            {previous && previous.status !== 'standard' && (
              <button type="button" className="btn h-7 px-2 text-xs" aria-label={`Still applies to ${label}`} onClick={() => decide(previous)}>Still applies</button>
            )}
            {status !== 'standard' && <button type="button" className="btn h-7 px-2 text-xs" aria-label={`Use standard for ${label}`} onClick={() => decide({ status: 'standard' })}>Use standard</button>}
            <button type="button" data-trigger="custom" className="btn h-7 px-2 text-xs" aria-label={`Write our own for ${label}`} onClick={() => openForm('custom')}>Write our own</button>
            <button type="button" data-trigger="skipped" className="btn h-7 px-2 text-xs" aria-label={`${label} is not needed`} onClick={() => openForm('skipped')}>Not needed</button>
            {changing && <button type="button" className="btn h-7 px-2 text-xs" onClick={() => { focusNext.current = '[data-change]'; setChanging(false) }}>Cancel</button>}
          </div>
        </>
      )}

      {open && form && (
        <form
          className="mt-2 space-y-1.5"
          onSubmit={(e) => {
            e.preventDefault()
            if (!text.trim()) return
            clearDraft(draftKey, form)
            decide(decisionOf(form, text.trim()))
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') closeForm()
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) e.currentTarget.requestSubmit()
          }}
        >
          <label className="block text-xs font-semibold">
            {form === 'custom' ? 'What happens instead' : 'Why it is not needed (required)'}
            <textarea autoFocus required rows={3} className="field mt-1 text-sm font-normal" value={text} onChange={(e) => writeDraft(draftKey, form, e.target.value)} />
          </label>
          <div className="flex gap-1.5">
            <button type="submit" className="btn-primary h-7 text-xs" disabled={!text.trim()}>Save</button>
            <button type="button" className="btn h-7 text-xs" onClick={closeForm}>Close</button>
            {draft?.[form] !== undefined && <button type="button" className="btn h-7 text-xs" onClick={() => { clearDraft(draftKey, form); closeForm() }}>Discard draft</button>}
          </div>
        </form>
      )}
    </li>
  )
}
