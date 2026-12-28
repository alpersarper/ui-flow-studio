import { useEffect, useRef, type KeyboardEvent } from 'react'
import type { ScreenElement } from '@/model'
import { elementName } from './elements'
import { rectOf, type HandleId } from './geometry'

interface Props {
  element: ScreenElement
  scale: number
  selected: boolean
  /** A drawing tool is active, so the cursor must not promise moving. */
  placing: boolean
  /** Label of the previewed state when this element causes it. */
  cause: string | null
  handles: readonly HandleId[]
  editing: boolean
  onKeyDown(e: KeyboardEvent): void
  onCommitText(text: string): void
}

const HANDLE_AT: Record<HandleId, [number, number, string]> = {
  nw: [0, 0, 'nwse-resize'], n: [50, 0, 'ns-resize'], ne: [100, 0, 'nesw-resize'], e: [100, 50, 'ew-resize'],
  se: [100, 100, 'nwse-resize'], s: [50, 100, 'ns-resize'], sw: [0, 100, 'nesw-resize'], w: [0, 50, 'ew-resize'],
}

/** Invisible hit area over one element, plus its selection, resize handles and note editing. */
export function ElementBox({ element, scale, selected, placing, cause, handles, editing, onKeyDown, onCommitText }: Props) {
  const r = rectOf(element)
  return (
    <div
      data-element-id={element.id} data-kind={element.kind} role="button" tabIndex={0} aria-pressed={selected}
      aria-label={`${elementName(element)}${cause ? `, causes ${cause}` : ''}`}
      onKeyDown={onKeyDown}
      className={`absolute ${placing ? '' : 'cursor-move'} ${selected ? 'outline-2 outline-accent outline-solid' : cause ? 'outline-2 outline-accent outline-dashed' : 'hover:outline-1 hover:outline-accent hover:outline-solid'}`}
      style={{ left: r.x * scale, top: r.y * scale, width: r.width * scale, height: r.height * scale }}
    >
      {cause && <span className="pointer-events-none absolute -top-5 left-0 rounded bg-accent px-1.5 text-xs font-medium whitespace-nowrap text-white">Causes {cause}</span>}
      {editing && element.kind === 'note' && <NoteEditor text={element.text} onCommit={onCommitText} />}
      {handles.map((h) => {
        const [left, top, cursor] = HANDLE_AT[h]
        return <span key={h} data-handle={h} data-testid={`handle-${h}`} className="absolute size-2.5 -translate-1/2 rounded-sm border border-accent bg-surface" style={{ left: `${left}%`, top: `${top}%`, cursor }} />
      })}
    </div>
  )
}

function NoteEditor({ text, onCommit }: { text: string; onCommit(text: string): void }) {
  const ref = useRef<HTMLTextAreaElement>(null)
  const done = useRef(false)
  useEffect(() => ref.current?.focus(), [])
  const commit = () => {
    if (done.current) return
    done.current = true
    onCommit(ref.current!.value)
  }
  return (
    <textarea
      ref={ref} aria-label="Note text" defaultValue={text} placeholder="Type a note" onBlur={commit}
      onKeyDown={(e) => {
        e.stopPropagation()
        if (e.key === 'Escape' || (e.key === 'Enter' && (e.metaKey || e.ctrlKey))) e.currentTarget.blur()
      }}
      className="field absolute inset-0 min-h-16 min-w-40 resize-none text-sm shadow-md"
    />
  )
}
