import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react'
import type { Catalog, NoteElement, Screen, ScreenElement, StateKind } from '@/model'
import { ScreenPreview } from '@/preview'
import { newId, useProjectStore } from '@/store'
import { elementName, newComponent } from './elements'
import { clampRect, fromCorners, GRID, HANDLES, penPath, rectOf, resize, snap, translate, type HandleId, type Point } from './geometry'
import { ElementBox } from './ElementBox'
import type { Tool } from './Palette'
import { isTyping } from './typing'

type Drag =
  | { mode: 'move'; start: Point; original: ScreenElement }
  | { mode: 'resize'; start: Point; original: ScreenElement; handle: HandleId }
  | { mode: 'create'; start: Point }
  | { mode: 'pen'; points: Point[] }

/** Smaller pointer movements than this (screen px) are a click, not a drag. */
const CLICK_PX = 4
const NOTE_SIZE = { width: 240, height: 104 }
const PADDING = 24
/** Widest a portrait screen is drawn: a phone stays phone sized, a long page stays readable. */
const maxPortraitWidth = (logicalWidth: number) => (logicalWidth <= 480 ? 420 : 720)

interface Props {
  screen: Screen
  catalog: Catalog
  tool: Tool
  onTool(tool: Tool): void
  selectedId: string | null
  /** `inspect` = open the Selection tab. Freshly placed things leave the States tab in front. */
  onSelect(id: string | null, inspect?: boolean): void
  previewState: StateKind
  slowMessage: string
  causeIds: string[]
  causeLabel: string
  onDeleted(name: string): void
}

export function Canvas({ screen, catalog, tool, onTool, selectedId, onSelect, previewState, slowMessage, causeIds, causeLabel, onDeleted }: Props) {
  const { addElement, updateElement, removeElement } = useProjectStore.getState()
  const frameRef = useRef<HTMLDivElement>(null)
  const surfaceRef = useRef<HTMLDivElement>(null)
  const [frame, setFrame] = useState({ width: 0, height: 0 })
  /** The element as it looks mid-gesture; committed to the store once, at the end. */
  const [draft, setDraft] = useState<ScreenElement | null>(null)
  const [newNote, setNewNote] = useState<NoteElement | null>(null)
  const [editingNote, setEditingNote] = useState<string | null>(null)
  const [stroke, setStroke] = useState<Point[] | null>(null)
  const drag = useRef<Drag | null>(null)
  const moved = useRef(false)
  const startClient = useRef<Point>([0, 0])

  useLayoutEffect(() => {
    const el = frameRef.current!
    const measure = () => setFrame({ width: el.clientWidth, height: el.clientHeight })
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const { size } = screen
  // The offline banner sits at the very top, which may be scrolled away.
  useEffect(() => {
    if (previewState === 'offline') frameRef.current?.scrollTo({ top: 0 })
  }, [previewState])
  // Landscape screens fit whole. Portrait ones fit by width and scroll.
  const fitWidth = (frame.width - PADDING * 2) / size.width
  const scale = Math.max(0.05, size.height > size.width
    ? Math.min(fitWidth, maxPortraitWidth(size.width) / size.width)
    : Math.min(fitWidth, (frame.height - PADDING * 2) / size.height))

  const elements = screen.elements.map((e) => (draft?.id === e.id ? draft : e))
  if (draft && !elements.includes(draft)) elements.push(draft)
  if (newNote) elements.push(newNote)

  const pointOf = (e: { clientX: number; clientY: number }): Point => {
    const box = surfaceRef.current!.getBoundingClientRect()
    return [(e.clientX - box.left) / scale, (e.clientY - box.top) / scale]
  }

  const onPointerDown = (e: ReactPointerEvent) => {
    if (e.button !== 0 || (e.target instanceof HTMLElement && e.target.closest('textarea'))) return
    // Commits whatever field is being typed in before the canvas changes.
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    e.preventDefault()
    surfaceRef.current!.setPointerCapture(e.pointerId)
    const start = pointOf(e)
    startClient.current = [e.clientX, e.clientY]
    moved.current = false
    const target = e.target as HTMLElement
    const id = target.closest<HTMLElement>('[data-element-id]')?.dataset.elementId
    const element = screen.elements.find((x) => x.id === id)
    // Keyboard shortcuts only listen to the canvas, so every click on it leaves focus inside.
    const focusable = element ? surfaceRef.current!.querySelector<HTMLElement>(`[data-element-id="${element.id}"]`) : surfaceRef.current
    focusable?.focus({ preventScroll: true })
    const handle = target.dataset.handle as HandleId | undefined

    if (handle && element) drag.current = { mode: 'resize', start, original: element, handle }
    else if (tool.type === 'pen') {
      drag.current = { mode: 'pen', points: [start] }
      setStroke([start])
    } else if (tool.type === 'place' || (tool.type === 'note' && !element)) drag.current = { mode: 'create', start }
    else if (element) {
      onSelect(element.id, true)
      drag.current = { mode: 'move', start, original: element }
      if (tool.type === 'note') onTool({ type: 'select' })
    } else onSelect(null)
  }

  const createdRect = (start: Point, now: Point, snapOn: boolean) =>
    fromCorners([snap(start[0], snapOn), snap(start[1], snapOn)], [snap(now[0], snapOn), snap(now[1], snapOn)])

  const onPointerMove = (e: ReactPointerEvent) => {
    const d = drag.current
    if (!d) return
    if (Math.hypot(e.clientX - startClient.current[0], e.clientY - startClient.current[1]) > CLICK_PX) moved.current = true
    const now = pointOf(e)
    const snapOn = !e.altKey
    if (d.mode === 'pen') {
      const last = d.points.at(-1)!
      if (Math.hypot(now[0] - last[0], now[1] - last[1]) * scale < 2) return
      d.points.push([Math.round(now[0]), Math.round(now[1])])
      setStroke([...d.points])
      return
    }
    if (!moved.current) return
    if (d.mode === 'move') {
      const r = rectOf(d.original)
      const to = clampRect({ ...r, x: snap(r.x + now[0] - d.start[0], snapOn), y: snap(r.y + now[1] - d.start[1], snapOn) }, size)
      setDraft(translate(d.original, to.x - r.x, to.y - r.y))
    } else if (d.mode === 'resize' && d.original.kind !== 'pen') {
      setDraft({ ...d.original, rect: resize(d.original.rect, d.handle, now[0] - d.start[0], now[1] - d.start[1], snapOn) })
    } else if (d.mode === 'create') {
      const rect = createdRect(d.start, now, snapOn)
      const component = tool.type === 'place' ? catalog.components.find((c) => c.id === tool.componentId) : undefined
      setDraft(component
        ? { ...newComponent(component, screen.elements, [rect.x, rect.y], size, rect), id: 'draft' }
        : { kind: 'note', id: 'draft', text: '', rect })
    }
  }

  const onPointerUp = (e: ReactPointerEvent) => {
    const d = drag.current
    drag.current = null
    if (!d) return
    const made = draft
    setDraft(null)
    if (d.mode === 'pen') {
      setStroke(null)
      const points = d.points.length > 1 ? d.points : null
      if (points) addElement(screen.id, { kind: 'pen', id: newId(), points: points as [number, number][] })
    } else if (d.mode === 'create') {
      const snapOn = !e.altKey
      const drawn = moved.current ? createdRect(d.start, pointOf(e), snapOn) : null
      const at: Point = drawn ? [drawn.x, drawn.y] : [snap(d.start[0], snapOn), snap(d.start[1], snapOn)]
      const big = drawn && drawn.width >= GRID * 2 && drawn.height >= GRID * 2 ? drawn : undefined
      if (tool.type === 'place') {
        const component = catalog.components.find((c) => c.id === tool.componentId)
        if (component) {
          const element = newComponent(component, screen.elements, at, size, big)
          addElement(screen.id, element)
          onSelect(element.id)
        }
      } else {
        const rect = clampRect({ x: at[0], y: at[1], ...(big ? { width: big.width, height: big.height } : NOTE_SIZE) }, size)
        const note: NoteElement = { kind: 'note', id: newId(), text: '', rect }
        setNewNote(note)
        setEditingNote(note.id)
        onSelect(null)
      }
      onTool({ type: 'select' })
    } else if (made && moved.current) {
      updateElement(screen.id, made.id, made.kind === 'pen' ? { points: made.points } : { rect: made.rect })
    }
  }

  const cancel = () => {
    drag.current = null
    setDraft(null)
    setStroke(null)
  }

  const commitNote = (note: NoteElement, text: string) => {
    setEditingNote(null)
    if (note.id === newNote?.id) {
      setNewNote(null)
      if (text.trim()) {
        addElement(screen.id, { ...note, text })
        // Only take the selection if the user has not picked something else meanwhile.
        if (!drag.current) onSelect(note.id)
      }
    } else if (!text.trim()) removeElement(screen.id, note.id)
    else if (text !== note.text) updateElement(screen.id, note.id, { text })
  }

  // Keyboard shortcuts. Held arrow keys move a draft and commit once, on release.
  const nudge = useRef<ScreenElement | null>(null)
  const commitNudge = () => {
    const e = nudge.current
    if (!e) return
    nudge.current = null
    setDraft(null)
    updateElement(screen.id, e.id, e.kind === 'pen' ? { points: e.points } : { rect: e.rect })
  }
  const keys = useRef<(e: KeyboardEvent) => void>(() => {})
  /** Focus falls to body when a focused element disappears; that still counts if the canvas was clicked last. */
  const clickedLast = useRef(false)
  keys.current = (e) => {
    if (isTyping(e.target)) return
    const fromCanvas = surfaceRef.current!.contains(e.target as Node) || (e.target === document.body && clickedLast.current)
    const mod = e.metaKey || e.ctrlKey
    const key = e.key.toLowerCase()
    if (key === 'escape') {
      if (drag.current) return cancel()
      if (tool.type !== 'select') return onTool({ type: 'select' })
      return onSelect(null)
    }
    if (!mod && !e.altKey && (key === 'v' || key === 'n' || key === 'p')) return onTool({ type: key === 'v' ? 'select' : key === 'n' ? 'note' : 'pen' })
    const selected = nudge.current ?? screen.elements.find((x) => x.id === selectedId)
    if (!selected || !fromCanvas) return
    if (mod && key === 'd') {
      e.preventDefault()
      commitNudge()
      const r = rectOf(selected)
      const to = clampRect({ ...r, x: r.x + GRID * 2, y: r.y + GRID * 2 }, size)
      const copy = { ...translate(selected, to.x - r.x, to.y - r.y), id: newId() }
      addElement(screen.id, copy)
      onSelect(copy.id)
    } else if (!mod && (key === 'delete' || key === 'backspace')) {
      e.preventDefault()
      nudge.current = null
      setDraft(null)
      removeElement(screen.id, selected.id)
      onSelect(null)
      surfaceRef.current!.focus({ preventScroll: true })
      onDeleted(elementName(selected))
    } else if (!mod && key.startsWith('arrow')) {
      e.preventDefault()
      const step = e.shiftKey ? GRID : 1
      const r = rectOf(selected)
      const to = clampRect({
        ...r,
        x: r.x + (key === 'arrowleft' ? -step : key === 'arrowright' ? step : 0),
        y: r.y + (key === 'arrowup' ? -step : key === 'arrowdown' ? step : 0),
      }, size)
      nudge.current = translate(selected, to.x - r.x, to.y - r.y)
      setDraft(nudge.current)
      // Follow it when it moves out of the scrolled area.
      requestAnimationFrame(() => surfaceRef.current?.querySelector(`[data-element-id="${selected.id}"]`)?.scrollIntoView({ block: 'nearest' }))
    }
  }
  const release = useRef(commitNudge)
  release.current = commitNudge
  useEffect(() => {
    const down = (e: KeyboardEvent) => keys.current(e)
    const up = (e: KeyboardEvent) => { if (e.key.startsWith('Arrow')) release.current() }
    const pointer = (e: PointerEvent) => { clickedLast.current = !!surfaceRef.current?.contains(e.target as Node) }
    window.addEventListener('pointerdown', pointer, true)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('pointerdown', pointer, true)
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      release.current()
    }
  }, [])

  const onElementKey = (id: string) => (e: ReactKeyboardEvent) => {
    const element = screen.elements.find((x) => x.id === id)
    if (e.key !== 'Enter' && e.key !== ' ') return
    e.preventDefault()
    if (element?.kind === 'note' && selectedId === id) setEditingNote(id)
    else onSelect(id, true)
  }

  // The preview gets the mid-gesture geometry so components follow the pointer.
  const shown = { ...screen, elements: elements.filter((e) => !(e.kind === 'note' && e.id === editingNote)) }

  return (
    <div ref={frameRef} data-testid="canvas-scroll" className="relative flex min-h-0 flex-1 overflow-auto">
      {/* Auto margins centre the screen without cutting off its top once it is taller than the area. */}
      <div
        ref={surfaceRef} data-testid="canvas" role="group" tabIndex={-1} aria-label={`Canvas, ${screen.name}`}
        className={`relative m-auto shrink-0 touch-none outline-none bg-surface shadow-md ring-1 ring-line select-none ${tool.type === 'select' ? '' : 'cursor-crosshair'}`}
        style={{ width: size.width * scale, height: size.height * scale }}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={cancel}
        onDoubleClick={(e) => {
          // Pointer capture retargets the event to the surface, so look under the pointer.
          const id = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-element-id]')?.dataset.elementId
          if (screen.elements.some((x) => x.id === id && x.kind === 'note')) setEditingNote(id!)
        }}
      >
        <div className="pointer-events-none absolute inset-0 overflow-hidden" inert>
          <ScreenPreview screen={shown} catalog={catalog} state={previewState} slowMessage={slowMessage} width={size.width * scale} showAnnotations />
        </div>
        {elements.map((element) => (
          <ElementBox
            key={element.id} element={element} scale={scale} selected={element.id === selectedId} placing={tool.type !== 'select'}
            cause={causeIds.includes(element.id) ? causeLabel : null}
            handles={element.id === selectedId && element.kind !== 'pen' && tool.type === 'select' ? HANDLES : []}
            editing={element.kind === 'note' && element.id === editingNote}
            onKeyDown={onElementKey(element.id)} onCommitText={(text) => element.kind === 'note' && commitNote(element, text)}
          />
        ))}
        {stroke && stroke.length > 1 && (
          <svg className="pointer-events-none absolute inset-0 size-full" viewBox={`${0} ${0} ${size.width} ${size.height}`} aria-hidden>
            <path d={penPath(stroke)} fill="none" stroke="var(--color-ink)" strokeWidth={3 / Math.max(scale, 0.4)} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </div>
    </div>
  )
}
