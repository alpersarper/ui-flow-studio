import { TriangleAlert } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { effectiveStandard, standardProblems } from '@/core'
import { standardSchema, type Screen, type Standard } from '@/model'
import { useProjectStore } from '@/store'
import { CommitInput } from '@/ui/CommitField'

type Key = keyof Standard

const FIELDS: { key: Key; label: string; type: 'number' | 'text' | 'checkbox' }[] = [
  { key: 'loadingDelayMs', label: 'Loading UI after (ms)', type: 'number' },
  { key: 'slowAfterMs', label: 'Slow message after (ms)', type: 'number' },
  { key: 'slowMessage', label: 'Slow message', type: 'text' },
  { key: 'timeoutMs', label: 'Give up after (ms)', type: 'number' },
  { key: 'autoRetries', label: 'Automatic retries (0 to 5)', type: 'number' },
  { key: 'allowCancel', label: 'Offer Cancel when slow', type: 'checkbox' },
  { key: 'keepStaleOnRetry', label: 'Keep old data while retrying', type: 'checkbox' },
  { key: 'lockWhileSubmitting', label: 'Lock the button while submitting', type: 'checkbox' },
  { key: 'optimisticUpdates', label: 'Show changes before the server confirms', type: 'checkbox' },
]

const parse = (key: Key, value: string | boolean): Partial<Standard> | null => {
  const type = FIELDS.find((f) => f.key === key)!.type
  if (type === 'number' && String(value).trim() === '') return null
  const result = standardSchema.partial().safeParse({ [key]: type === 'number' ? Number(value) : value })
  return result.success ? result.data : null
}

/** The standard as it would be with what is typed now; values that do not parse are left out. */
const withTyped = (base: Standard, typed: Record<string, string | boolean>): Standard =>
  FIELDS.reduce((all, f) => (f.key in typed ? { ...all, ...parse(f.key, typed[f.key]!) } : all), base)

function Problems({ standard }: { standard: Standard }) {
  const problems = standardProblems(standard)
  if (!problems.length) return null
  return (
    <ul role="status" className="space-y-1 rounded-md border border-change p-2 text-xs">
      {problems.map((p) => <li key={p.kind} className="flex gap-1.5"><TriangleAlert size={13} className="mt-0.5 shrink-0 text-change" aria-hidden />{p.text}</li>)}
    </ul>
  )
}

interface FieldProps { field: (typeof FIELDS)[number]; value: Standard[Key]; onChange(value: string | boolean): void; onType(value: string): void }

function Field({ field, value, onChange, onType }: FieldProps) {
  if (field.type === 'checkbox') {
    return <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={value as boolean} onChange={(e) => onChange(e.target.checked)} />{field.label}</label>
  }
  return (
    <label className="block text-xs">
      {field.label}
      <CommitInput className="field mt-0.5" inputMode={field.type === 'number' ? 'numeric' : 'text'} value={String(value)} onCommit={onChange} onInput={(e) => onType(e.currentTarget.value)} />
    </label>
  )
}

export function TimingPanel({ screen }: { screen: Screen }) {
  const standard = useProjectStore((s) => s.project.standard)
  const [error, setError] = useState<string | null>(null)
  // Bumped after a rejected value so the field shows the stored one again.
  const [revision, setRevision] = useState(0)
  const [typed, setTyped] = useState<Record<string, string>>({})
  const effective = effectiveStandard(standard, screen)

  const commit = (key: Key, value: string | boolean) => {
    const patch = parse(key, value)
    setTyped(({ [key]: _, ...rest }) => rest)
    if (patch) {
      setError(null)
      useProjectStore.getState().updateStandard(patch)
    } else {
      setError(`"${value}" is not a valid value for ${FIELDS.find((f) => f.key === key)!.label}.`)
      setRevision((n) => n + 1)
    }
  }

  return (
    <details className="rounded-lg border border-line">
      <summary className="cursor-pointer p-2.5 font-semibold">Timing on this screen{screen.deviation ? ' (differs from project)' : ''}{standardProblems(effective).length ? ' · check the timings' : ''}</summary>
      <div className="space-y-2 border-t border-line p-2.5">
        <Problems standard={withTyped(standard, typed)} />
        <fieldset className="space-y-2">
          <legend className="mb-1 text-xs font-semibold">Project standard. Applies to all screens.</legend>
          {FIELDS.map((f) => <Field key={`${f.key}-${revision}`} field={f} value={standard[f.key]} onChange={(v) => commit(f.key, v)} onType={(v) => setTyped((t) => ({ ...t, [f.key]: v }))} />)}
        </fieldset>
        {error && <p role="alert" className="text-xs font-medium">{error}</p>}
        <Deviation key={JSON.stringify(screen.deviation)} screen={screen} />
      </div>
    </details>
  )
}

let focusNext = false

/** This screen only. Saved as one step, with the reason. */
function Deviation({ screen }: { screen: Screen }) {
  const standard = useProjectStore((s) => s.project.standard)
  const updateScreen = useProjectStore((s) => s.updateScreen)
  const [editing, setEditing] = useState(false)
  const [values, setValues] = useState<Record<string, string | boolean>>({})
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)
  const effective = effectiveStandard(standard, screen)
  const triggerRef = useRef<HTMLButtonElement>(null)
  /** Closing the form, or removing the deviation, unmounts the focused button. */
  const refocus = useRef(focusNext)
  focusNext = false
  useEffect(() => {
    if (!refocus.current || editing) return
    refocus.current = false
    triggerRef.current?.focus()
  })
  const close = () => {
    refocus.current = true
    setEditing(false)
    setError(null)
  }

  const start = () => {
    setValues(Object.fromEntries(FIELDS.map((f) => [f.key, f.type === 'checkbox' ? effective[f.key] as boolean : String(effective[f.key])])))
    setReason(screen.deviation?.reason ?? '')
    setEditing(true)
  }
  const save = () => {
    const changed: Partial<Standard> = {}
    for (const f of FIELDS) {
      const patch = parse(f.key, values[f.key]!)
      if (!patch) return setError(`"${values[f.key]}" is not a valid value for ${f.label}.`)
      if (patch[f.key] !== standard[f.key]) Object.assign(changed, patch)
    }
    if (!Object.keys(changed).length) return setError('Change at least one value, or cancel.')
    if (!reason.trim()) return setError('Say why this screen is different.')
    updateScreen(screen.id, { deviation: { values: changed, reason: reason.trim() } })
    // The parent remounts this form for the new deviation, so ask the new one to take focus.
    focusNext = true
    close()
  }

  if (!editing) {
    return (
      <div className="space-y-1.5 border-t border-line pt-2">
        <p className="text-xs font-semibold">This screen only</p>
        {screen.deviation ? (
          <>
            <ul className="text-xs">
              {FIELDS.filter((f) => screen.deviation!.values[f.key] !== undefined).map((f) => <li key={f.key}>{f.label}: {String(screen.deviation!.values[f.key])}</li>)}
            </ul>
            <p className="text-xs break-words text-muted">Why: {screen.deviation.reason}</p>
            <Problems standard={effective} />
            <div className="flex gap-1.5">
              <button ref={triggerRef} type="button" className="btn h-7 text-xs" onClick={start}>Edit deviation</button>
              <button type="button" className="btn h-7 text-xs" onClick={() => { focusNext = true; updateScreen(screen.id, { deviation: undefined }) }}>Remove deviation</button>
            </div>
          </>
        ) : <button ref={triggerRef} type="button" className="btn h-7 text-xs" onClick={start}>Deviate on this screen</button>}
      </div>
    )
  }
  return (
    <form className="space-y-2 border-t border-line pt-2" onSubmit={(e) => { e.preventDefault(); save() }}>
      <Problems standard={withTyped(standard, values)} />
      <fieldset className="space-y-2">
        <legend className="mb-1 text-xs font-semibold">Values for this screen only</legend>
        {FIELDS.map((f) => f.type === 'checkbox' ? (
          <label key={f.key} className="flex items-center gap-2 text-xs"><input type="checkbox" checked={!!values[f.key]} onChange={(e) => setValues({ ...values, [f.key]: e.target.checked })} />{f.label}</label>
        ) : (
          <label key={f.key} className="block text-xs">{f.label}<input className="field mt-0.5" value={String(values[f.key])} onChange={(e) => setValues({ ...values, [f.key]: e.target.value })} /></label>
        ))}
      </fieldset>
      <label className="block text-xs font-semibold">Why this screen is different (required)<textarea rows={2} className="field mt-1 font-normal" value={reason} onChange={(e) => setReason(e.target.value)} /></label>
      {error && <p role="alert" className="text-xs font-medium">{error}</p>}
      <div className="flex gap-1.5">
        <button type="submit" className="btn-primary h-7 text-xs">Save deviation</button>
        <button type="button" className="btn h-7 text-xs" onClick={close}>Cancel</button>
      </div>
    </form>
  )
}
