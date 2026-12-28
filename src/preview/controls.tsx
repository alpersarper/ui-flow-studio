import { ChevronDown, CircleAlert, CircleCheck, Search, Trash2 } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Archetype, Trait } from '@/model'
import { LONG } from './content'
import { Spinner } from './pieces'
import type { Mode } from './view'

export interface ControlProps {
  archetype: Archetype
  label: string
  width: number
  height: number
  mode: Mode
  traits: Trait[]
  /** A mutating action that cannot be used right now. */
  disabled: boolean
  filtered: boolean
}

const FIELDS = [['Name', 'Dana Whitfield'], ['Email', 'dana@example.com'], ['Amount', '4,820.00'], ['Reference', 'REF-20418'], ['Due date', 'May 14'], ['Notes', 'Net 30']] as const
const box = 'flex min-w-0 items-center gap-2 rounded-md border bg-surface px-2.5'

function Invalid({ children }: { children: ReactNode }) {
  return <p className="flex min-w-0 items-center gap-1 text-xs font-medium text-change"><CircleAlert size={12} className="shrink-0" aria-hidden /><span className="truncate">{children}</span></p>
}

function Form({ label, width, height, mode, disabled }: ControlProps) {
  const invalid = mode === 'validation'
  const busy = mode === 'submitting'
  const notice = mode === 'submit-error' ? 'Not saved. Your input is still here.' : mode === 'submit-success' ? 'Saved.' : null
  const columns = width >= 640 ? 2 : 1
  const rowH = invalid ? 76 : 60
  const count = Math.min(FIELDS.length, Math.max(1, Math.floor((height - (height >= 160 ? 100 : 56) - (notice ? 30 : 0)) / rowH)) * columns)
  const Icon = mode === 'submit-success' ? CircleCheck : CircleAlert
  return (
    <div className="flex h-full w-full flex-col gap-2 overflow-hidden rounded-lg border border-line bg-surface p-3">
      {height >= 160 && <p className="shrink-0 truncate font-semibold">{label}</p>}
      {notice && <p className="flex shrink-0 items-center gap-1.5 rounded-md border border-ink bg-sunken px-2 py-1 text-xs font-medium"><Icon size={14} className="shrink-0" aria-hidden /><span className="truncate">{notice}</span></p>}
      <div className="grid min-h-0 flex-1 content-start gap-x-3 gap-y-2 overflow-hidden" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0,1fr))` }}>
        {FIELDS.slice(0, count).map(([name, value]) => (
          <div key={name} className="flex min-w-0 flex-col gap-0.5">
            <span className="truncate text-xs text-muted">{name}</span>
            <span className={`${box} h-8 text-[13px] ${invalid ? 'border-change' : 'border-line'} ${busy ? 'opacity-55' : ''}`}><span className="truncate">{invalid && name === 'Email' ? 'dana@' : value}</span></span>
            {invalid && <Invalid>{name === 'Email' ? 'Enter a full email address' : `Check the ${name.toLowerCase()}`}</Invalid>}
          </div>
        ))}
      </div>
      <span className={`inline-flex h-8 shrink-0 items-center gap-1.5 self-end rounded-md bg-ink px-4 text-[13px] font-medium text-white ${disabled || busy ? 'opacity-45' : ''}`}>
        {busy && <Spinner />}{busy ? 'Saving…' : 'Save'}
      </span>
    </div>
  )
}

/** Search and select look alike; only the icon and the resting value differ. */
function Field({ archetype, label, height, mode, filtered }: ControlProps) {
  const select = archetype === 'select'
  const invalid = mode === 'validation'
  const value = mode === 'long' ? LONG : filtered ? (select ? 'Archived' : 'zzz') : mode === 'validation' ? '!!' : ''
  return (
    <div className="flex h-full w-full flex-col justify-center gap-0.5 overflow-hidden">
      <span className={`${box} min-h-0 flex-1 ${invalid ? 'border-change' : 'border-line'}`} style={{ maxHeight: 48 }}>
        {!select && <Search size={15} className="shrink-0 text-muted" aria-hidden />}
        <span className={`min-w-0 flex-1 truncate text-[13px] ${value ? '' : 'text-muted'}`}>{value || label}</span>
        {select && <ChevronDown size={15} className="shrink-0 text-muted" aria-hidden />}
      </span>
      {invalid && height >= 44 && <Invalid>This value is not accepted</Invalid>}
    </div>
  )
}

function Button({ label, mode, traits, disabled }: ControlProps) {
  const destructive = traits.includes('destructive')
  const primary = destructive || traits.includes('mutates')
  const busy = mode === 'submitting'
  return (
    <span className={`flex h-full w-full items-center justify-center gap-1.5 overflow-hidden rounded-md border px-2 text-[13px] font-medium ${primary ? 'border-ink bg-ink text-white' : 'border-line bg-surface'} ${disabled || busy ? 'opacity-45' : ''}`}>
      {busy ? <Spinner /> : destructive && mode !== 'submit-success' && mode !== 'submit-error' ? <Trash2 size={14} className="shrink-0" aria-hidden /> : null}
      {mode === 'submit-success' && <CircleCheck size={14} className="shrink-0" aria-hidden />}
      {mode === 'submit-error' && <CircleAlert size={14} className="shrink-0" aria-hidden />}
      <span className="truncate">{mode === 'long' ? LONG : label}</span>
    </span>
  )
}

export function ControlBody(props: ControlProps) {
  if (props.archetype === 'form') return <Form {...props} />
  if (props.archetype === 'button') return <Button {...props} />
  return <Field {...props} />
}
