import { Handle, Position, useConnection, useUpdateNodeInternals, type Node, type NodeProps } from '@xyflow/react'
import { Check, Minus, Pencil, Play } from 'lucide-react'
import { useEffect, useState, type KeyboardEvent } from 'react'
import { analyzeScreen, liveComponents, screenQuestions, STATE_LABELS } from '@/core'
import { openEditor } from '@/editor/focus'
import { ScreenPreview } from '@/preview'
import type { ComponentElement } from '@/model'
import { useProjectStore } from '@/store'

export type ScreenNodeType = Node<Record<string, never>, 'screen'>
export const SCREEN_HANDLE = 'screen'
const WIDTH = 360
/** Taller previews are cut off here. */
const MAX_HEIGHT = 480
/** Handles of elements below the cut line up along the bottom edge, this far apart. */
const CUT_SPACING = 22

const CHIP = {
  missing: 'border-dashed border-undecided bg-undecided-soft text-undecided font-semibold',
  standard: 'border-line text-muted',
  custom: 'border-line text-muted',
  skipped: 'border-line text-skipped line-through',
}

/** Handles stay mounted so links have an anchor; they show on the node being pointed at or selected. */
const HANDLE = 'size-5! border-2! border-surface! bg-accent! shadow group-hover:opacity-100 focus-visible:opacity-100'

export function ScreenNode({ id, selected }: NodeProps<ScreenNodeType>) {
  const screen = useProjectStore((s) => s.project.screens.find((x) => x.id === id))
  const catalog = useProjectStore((s) => s.project.catalog)
  const isStart = useProjectStore((s) => s.project.startScreenId === id)
  const links = useProjectStore((s) => s.project.links)
  const connecting = useConnection((c) => c.inProgress)
  // Until the first link exists, the dots are the only clue to how it is made.
  const unlinked = useProjectStore((s) => s.project.screens.length > 1 && !s.project.links.length)
  const updateNodeInternals = useUpdateNodeInternals()
  // Undo can move elements while the node is mounted; the handle anchors must follow.
  useEffect(() => updateNodeInternals(id), [screen?.elements, links, id, updateNodeInternals])
  /** Keyboard way to link: the handle (element id or SCREEN_HANDLE) whose target is being picked. */
  const [linking, setLinking] = useState<string | null>(null)
  if (!screen) return null

  const asButton = (handle: string, label: string) => ({
    role: 'button', tabIndex: 0, title: `Drag to link from ${label}, or press Enter`, 'aria-label': `Link from ${label}`,
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key !== 'Enter' && e.key !== ' ') return
      e.preventDefault()
      e.stopPropagation()
      setLinking(handle)
    },
  })
  const link = (targetScreenId: string) => {
    useProjectStore.getState().addLink({ sourceScreenId: id, sourceElementId: linking === SCREEN_HANDLE ? null : linking, targetScreenId })
    setLinking(null)
  }

  const requirements = analyzeScreen(screen, catalog)
  const missing = requirements.filter((r) => r.status === 'missing').length
  const scale = WIDTH / screen.size.width
  const questions = screenQuestions(screen).length
  const handle = `${HANDLE} ${selected || unlinked ? '' : 'opacity-0'}`
  const live = new Set(liveComponents(screen).map((e) => e.id))
  const sources = screen.elements.filter((e) => e.kind === 'component' && (live.has(e.id) || links.some((l) => l.sourceElementId === e.id)))
  const fullHeight = screen.size.height * scale
  const height = Math.min(fullHeight, MAX_HEIGHT)
  const below = sources.filter((e) => e.kind === 'component' && (e.rect.y + e.rect.height / 2) * scale > height - 8).map((e) => e.id)
  const handleAt = (e: ComponentElement) => {
    const i = below.indexOf(e.id)
    return i < 0
      ? { left: Math.min(WIDTH, (e.rect.x + e.rect.width) * scale), top: (e.rect.y + e.rect.height / 2) * scale }
      : { left: WIDTH - i * CUT_SPACING, top: height }
  }

  return (
    <div data-testid={`screen-node-${screen.name}`} className={`group rounded-xl border bg-surface shadow-sm ${selected ? 'border-accent ring-2 ring-accent' : 'border-line'}`} style={{ width: WIDTH + 2 }}>
      {/* Accepts a link anywhere on the node, but only takes the pointer while one is being drawn. */}
      <Handle
        type="target" position={Position.Left} isConnectableStart={false}
        className={`absolute! inset-0! z-10 size-full! transform-none! rounded-xl! border-0! bg-transparent! ${connecting ? '' : 'pointer-events-none!'}`}
      />
      <div className="relative px-3 py-2">
        <div className="flex items-center gap-2">
          <h3 className="min-w-0 truncate font-semibold">{screen.name}</h3>
          {isStart ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-accent-soft px-2 text-xs font-medium"><Play size={10} aria-hidden />Start</span>
          ) : (
            <button type="button" className="btn nodrag h-6 px-2 text-xs text-muted" onClick={() => useProjectStore.getState().updateProject({ startScreenId: id })}>Set as start</button>
          )}
          <button type="button" className="btn nodrag ml-auto h-7 px-2 text-xs" aria-label={`Edit ${screen.name}`} onClick={() => openEditor(id)}><Pencil size={12} aria-hidden />Edit</button>
        </div>
        <p className={`text-xs font-semibold ${missing || questions ? 'text-undecided' : 'text-decided'}`}>
          {missing ? `${missing} undecided` : requirements.length ? 'Decided' : 'Empty'}
          {questions > 0 && `, ${questions} open ${questions === 1 ? 'question' : 'questions'}`}
        </p>
        <Handle type="source" id={SCREEN_HANDLE} position={Position.Right} className={handle} {...asButton(SCREEN_HANDLE, `the whole screen ${screen.name}`)} />
      </div>
      <div className="relative border-y border-line" style={{ height: height + 2 }}>
        <div className="pointer-events-none overflow-hidden" style={{ height }} inert>
          <ScreenPreview screen={screen} catalog={catalog} state="filled" width={WIDTH} />
        </div>
        {fullHeight > MAX_HEIGHT && (
          <p className="pointer-events-none absolute inset-x-0 bottom-0 border-t-2 border-dashed border-muted bg-surface/95 py-1 pl-3 text-xs font-medium">
            Cut off here. Open the screen to see the rest.
          </p>
        )}
        {sources.map((e) => e.kind === 'component' && (
          <Handle
            key={e.id} type="source" id={e.id} position={Position.Right} className={`${handle} z-[1]`} {...asButton(e.id, e.label)}
            data-testid={`source-${e.label}`}
            style={{ ...handleAt(e), right: 'auto', transform: 'translate(-50%, -50%)' }}
          />
        ))}
      </div>
      {linking && <TargetPicker sourceScreenId={id} onPick={link} onCancel={() => setLinking(null)} />}
      <ul className="flex flex-wrap gap-1 p-2" aria-label={`States of ${screen.name}`}>
        {requirements.map((r) => (
          <li key={r.kind}>
            <button type="button" className={`nodrag inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs ${CHIP[r.status]}`} title={r.reason} aria-label={`${STATE_LABELS[r.kind]}, ${r.status === 'missing' ? 'undecided' : r.status === 'skipped' ? 'not needed' : 'decided'}`} onClick={() => openEditor(id, r.kind)}>
              {r.status === 'missing' ? <span aria-hidden>?</span> : r.status === 'skipped' ? <Minus size={10} aria-hidden /> : <Check size={10} aria-hidden />}
              {STATE_LABELS[r.kind]}
            </button>
          </li>
        ))}
        {!requirements.length && <li className="text-xs text-muted">No components yet.</li>}
      </ul>
    </div>
  )
}

function TargetPicker({ sourceScreenId, onPick, onCancel }: { sourceScreenId: string; onPick(id: string): void; onCancel(): void }) {
  const screens = useProjectStore((s) => s.project.screens)
  const targets = screens.filter((s) => s.id !== sourceScreenId)
  return (
    <div role="group" aria-label="Link to" className="nodrag flex flex-wrap items-center gap-1 border-b border-line bg-sunken p-2" onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Escape') onCancel() }}>
      <span className="text-xs font-semibold">{targets.length ? 'Link to' : 'Add another screen first.'}</span>
      {targets.map((s, i) => <button key={s.id} type="button" autoFocus={i === 0} className="btn h-7 text-xs" onClick={() => onPick(s.id)}>{s.name}</button>)}
      <button type="button" autoFocus={!targets.length} className="btn h-7 text-xs" onClick={onCancel}>Cancel</button>
    </div>
  )
}
