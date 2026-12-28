import { Clock } from 'lucide-react'
import { memo } from 'react'
import { effectiveTraits, liveComponents } from '@/core'
import type { Catalog, ComponentElement, NoteElement, PenElement, Screen, StateKind } from '@/model'
import { ChromeBody } from './chrome'
import { ControlBody } from './controls'
import { DataBody, Problem, isDataArchetype } from './data'
import { ConfirmDialog, IntentOutline, Note, OfflineBanner, PenStrokes, Removed, Toast, at } from './overlays'
import { ActionChip, surface } from './pieces'
import { CLICKABLE, elementMode, type ViewContext } from './view'

export interface ScreenPreviewProps {
  screen: Screen
  catalog: Catalog
  /** 'pending' = nothing has loaded yet. */
  state: StateKind | 'pending'
  /** Shown in the slow state. */
  slowMessage?: string
  /** Rendered width in px; height follows the screen ratio. */
  width: number
  /** Draw notes, pen strokes and intent outlines. Default true. */
  showAnnotations?: boolean
  /** When set, components become clickable buttons. */
  onElementClick?: (elementId: string) => void
  onRetry?: () => void
  onCancel?: () => void
}

export const ScreenPreview = memo(function ScreenPreview({
  screen, catalog, state, slowMessage = 'This is taking longer than usual.', width, showAnnotations = true, onElementClick, onRetry, onCancel,
}: ScreenPreviewProps) {
  const { size, screenshot } = screen
  const scale = width / size.width
  const live = liveComponents(screen)
  const traits = new Map(live.map((e) => [e.id, effectiveTraits(e, catalog)]))
  const data = live.filter((e) => traits.get(e.id)!.includes('loads-data'))
  const context: ViewContext = {
    state, firstDataId: data[0]?.id, anyData: data.length > 0, anyPermissioned: live.some((e) => traits.get(e.id)!.includes('permissioned')),
  }
  // The slow message appears once, where there is most room for it.
  const slowHost = data.toSorted((a, b) => b.rect.width * b.rect.height - a.rect.width * a.rect.height)[0]
  const destructive = live.find((e) => traits.get(e.id)!.includes('destructive'))

  const component = (e: ComponentElement) => {
    if (e.intent === 'remove') {
      if (showAnnotations) return <Removed key={e.id} label={e.label} rect={e.rect} />
      return screenshot ? <div key={e.id} className="absolute bg-surface" style={at(e.rect)} /> : null
    }
    const archetype = catalog.components.find((c) => c.id === e.componentId)?.archetype ?? 'text'
    const own = traits.get(e.id)!
    const mode = elementMode(e.id, own, context)
    if (mode === 'hidden') return screenshot ? <div key={e.id} className="absolute rounded-md bg-sunken" style={at(e.rect)} /> : null

    const { width: w, height: h } = e.rect
    const disabled = state === 'offline' && own.includes('mutates')
    // Over a screenshot, what already exists and has not changed state shows through.
    const transparent = screenshot !== undefined && e.intent === 'existing' && mode === 'normal' && !disabled
    const body = () => {
      if (transparent) return null
      if (isDataArchetype(archetype)) return <DataBody archetype={archetype} label={e.label} width={w} height={h} mode={mode} onRetry={onRetry} />
      if (mode === 'pending' || mode === 'skeleton') return <div className={`${surface} ${mode === 'skeleton' ? 'animate-pulse bg-line' : ''}`} />
      if (mode === 'error' || mode === 'timeout' || mode === 'partial-error' || mode === 'empty' || mode === 'no-match' || mode === 'no-access') {
        return <Problem mode={mode} label={e.label} height={h} onRetry={onRetry} />
      }
      const inner = archetype === 'form' || archetype === 'button' || archetype === 'input' || archetype === 'select'
        ? <ControlBody archetype={archetype} label={e.label} width={w} height={h} mode={mode} traits={own} disabled={disabled} filtered={state === 'filtered-empty' && own.includes('filterable')} />
        : <ChromeBody archetype={archetype} label={e.label} height={h} long={mode === 'long'} />
      return screenshot ? <div className="h-full w-full bg-surface">{inner}</div> : inner
    }

    return (
      <div key={e.id} className="absolute" style={at(e.rect)}>
        {body()}
        {state === 'slow' && e.id === slowHost?.id && (
          <div className="absolute inset-0 flex items-center justify-center p-2">
            <div className="flex max-h-full max-w-full flex-col items-center gap-2 overflow-hidden rounded-lg border border-line bg-surface px-3 py-2 text-center shadow-md">
              <p className="flex min-w-0 items-center gap-1.5 text-[13px] font-medium"><Clock size={15} className="shrink-0" aria-hidden /><span className="line-clamp-2">{slowMessage}</span></p>
              {(onCancel || !onElementClick) && <ActionChip onClick={onCancel}>Cancel</ActionChip>}
            </div>
          </div>
        )}
        {onElementClick && CLICKABLE.has(mode) && state !== 'confirm' && (
          <button
            type="button" aria-label={e.label} disabled={disabled} onClick={() => onElementClick(e.id)}
            className="absolute inset-0 z-10 rounded-md enabled:hover:bg-accent/8" style={{ outlineWidth: scale > 0 ? 2 / Math.min(1, scale) : 2 }}
          />
        )}
      </div>
    )
  }

  const visible = screen.elements
  return (
    <div className="relative shrink-0 overflow-hidden bg-surface" style={{ width, height: size.height * scale }}>
      <div className="absolute top-0 left-0 isolate origin-top-left text-sm text-ink" style={{ width: size.width, height: size.height, transform: `scale(${scale})` }}>
        {screenshot && <img src={screenshot} alt="" className="absolute top-0 left-0" style={{ width: size.width, height: size.height }} />}
        {visible.map((e) => (e.kind === 'component' ? component(e) : null))}
        {showAnnotations && live.map((e) => (e.intent === 'new' || e.intent === 'change' ? <IntentOutline key={e.id} intent={e.intent} rect={e.rect} /> : null))}
        {showAnnotations && visible.filter((e): e is NoteElement => e.kind === 'note').map((n) => <Note key={n.id} note={n} />)}
        {showAnnotations && <PenStrokes strokes={visible.filter((e): e is PenElement => e.kind === 'pen')} size={size} />}
        {state === 'offline' && <OfflineBanner />}
        {(state === 'submit-error' || state === 'submit-success') && <Toast ok={state === 'submit-success'} />}
        {state === 'confirm' && (
          <ConfirmDialog
            action={destructive?.label ?? 'Continue'} onCancel={onCancel}
            onConfirm={onElementClick && destructive ? () => onElementClick(destructive.id) : undefined}
          />
        )}
      </div>
    </div>
  )
})
