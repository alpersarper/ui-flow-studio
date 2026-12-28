import { useEffect, useRef, useState, type ComponentProps } from 'react'

type Shared = { value: string; onCommit: (value: string) => void }

/** Keeps a local draft and commits once on blur (or Enter for inputs), so one edit is one undo step. */
function useDraft({ value, onCommit }: Shared) {
  const [draft, setDraft] = useState(value)
  const latest = useRef({ draft, value, onCommit })
  latest.current = { draft, value, onCommit }
  useEffect(() => setDraft(value), [value])
  const commit = () => {
    const { draft: d, value: v, onCommit: save } = latest.current
    if (d === v) return
    save(d)
    // If the value was refused, show what is really stored.
    setTimeout(() => setDraft(latest.current.value))
  }
  // Closing a panel unmounts the field without a blur event.
  useEffect(() => () => commit(), [])
  return { draft, setDraft, commit }
}

export function CommitInput({ value, onCommit, ...rest }: Shared & Omit<ComponentProps<'input'>, 'value' | 'onChange' | 'onBlur'>) {
  const { draft, setDraft, commit } = useDraft({ value, onCommit })
  return <input {...rest} value={draft} onChange={(e) => setDraft(e.target.value)} onBlur={commit} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }} />
}

export function CommitTextarea({ value, onCommit, ...rest }: Shared & Omit<ComponentProps<'textarea'>, 'value' | 'onChange' | 'onBlur'>) {
  const { draft, setDraft, commit } = useDraft({ value, onCommit })
  return <textarea {...rest} value={draft} onChange={(e) => setDraft(e.target.value)} onBlur={commit} />
}
