import { ArrowLeft, ImageUp, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { analyzeScreen, effectiveStandard, STATE_LABELS } from '@/core'
import type { CatalogComponent, Screen, StateKind } from '@/model'
import { useProjectStore, useUiStore } from '@/store'
import { CommitInput } from '@/ui/CommitField'
import { Canvas } from './Canvas'
import { useDeletedNotice } from './deleted'
import { newComponent } from './elements'
import { returnFocus, useEditorFocus } from './focus'
import { imageFiles, readScreenshot } from './image'
import { Palette, type Tool } from './Palette'
import { SelectionPanel } from './SelectionPanel'
import { StatesPanel } from './StatesPanel'
import { isTyping } from './typing'

export function ScreenEditor({ screenId }: { screenId: string }) {
  const screen = useProjectStore((s) => s.project.screens.find((x) => x.id === screenId))
  return screen ? <Editor screen={screen} /> : null
}

function Editor({ screen }: { screen: Screen }) {
  const catalog = useProjectStore((s) => s.project.catalog)
  const standard = useProjectStore((s) => s.project.standard)
  const { updateScreen, addElement } = useProjectStore.getState()
  const [tool, setTool] = useState<Tool>({ type: 'select' })
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [tab, setTab] = useState<'states' | 'selection'>('states')
  const [picked, setPicked] = useState<StateKind>(() => useEditorFocus.getState().state ?? 'filled')
  const [error, setError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const deleted = useDeletedNotice()
  const focus = (selector: string) => rootRef.current?.querySelector<HTMLElement>(selector)?.focus()

  // Opened on a particular state: start there. Otherwise on the way back out.
  useEffect(() => {
    focus(useEditorFocus.getState().state ? `[data-testid="state-${picked}"] [data-title]` : '[data-back]')
    return () => { returnFocus.screenId = screen.id }
  }, [])
  // Cleared a tick later, so a re-run of the effect above still sees it.
  useEffect(() => { const t = setTimeout(() => useEditorFocus.setState({ state: null })); return () => clearTimeout(t) }, [])

  const requirements = analyzeScreen(screen, catalog)
  const current = requirements.find((r) => r.kind === picked)
  const previewState = current?.kind ?? 'filled'
  const element = screen.elements.find((e) => e.id === selectedId)
  const shownTab = element ? tab : 'states'

  const select = (id: string | null, inspect = false) => {
    setSelectedId(id)
    setTab(inspect && id ? 'selection' : 'states')
  }
  const place = (component: CatalogComponent) => {
    const offset = 32 + (screen.elements.length % 10) * 24
    const placed = newComponent(component, screen.elements, [offset, offset], screen.size)
    addElement(screen.id, placed)
    setTool({ type: 'select' })
    select(placed.id)
    // Placed from the keyboard: move to it, so it can be nudged right away.
    requestAnimationFrame(() => focus(`[data-element-id="${placed.id}"]`))
  }

  const useImage = async (file: File | undefined) => {
    if (!file) return
    try {
      const { screenshot, size } = await readScreenshot(file)
      // What is already drawn lives in the current width, so keep it and follow the image's ratio, without cutting anything off.
      const width = screen.elements.length ? screen.size.width : size.width
      const bottom = Math.max(0, ...screen.elements.map((el) => (el.kind === 'pen' ? Math.max(...el.points.map(([, y]) => y)) : el.rect.y + el.rect.height)))
      updateScreen(screen.id, { screenshot, size: { width, height: Math.ceil(Math.max(bottom, (width * size.height) / size.width)) } })
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The image could not be used.')
    }
  }
  const paste = useRef(useImage)
  paste.current = useImage
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const [image] = imageFiles(e.clipboardData)
      if (image) {
        e.preventDefault()
        void paste.current(image)
      } else if (!isTyping(e.target) && e.clipboardData?.files.length) setError('Only images can be pasted as a screenshot.')
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [])

  const tabClass = (on: boolean) => `flex-1 border-b-2 py-2 font-medium disabled:opacity-45 ${on ? 'border-accent' : 'border-transparent text-muted'}`

  return (
    <div ref={rootRef} className="flex h-full min-h-0 flex-col" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void useImage(e.dataTransfer.files[0]) }}>
      <div className="flex items-center gap-2 border-b border-line bg-surface px-3 py-2">
        <button type="button" data-back className="btn" onClick={() => useUiStore.getState().editScreen(null)}><ArrowLeft size={15} aria-hidden />Back to board</button>
        <CommitInput aria-label="Screen name" className="field w-56 shrink-0 font-semibold" value={screen.name} onCommit={(name) => { if (name.trim() && name.trim() !== screen.name) updateScreen(screen.id, { name: name.trim() }) }} />
        <CommitInput aria-label="Screen purpose" className="field min-w-0 flex-1" placeholder="What is this screen for?" value={screen.purpose} onCommit={(purpose) => updateScreen(screen.id, { purpose })} />
        <button type="button" className="btn" onClick={() => fileRef.current?.click()}><ImageUp size={15} aria-hidden />{screen.screenshot ? 'Replace screenshot' : 'Add screenshot'}</button>
        {screen.screenshot && <button type="button" className="btn px-2" aria-label="Remove screenshot" title="Remove screenshot" onClick={() => updateScreen(screen.id, { screenshot: undefined })}><Trash2 size={15} /></button>}
        <input ref={fileRef} type="file" accept="image/*" hidden data-testid="screenshot-file" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; void useImage(f) }} />
      </div>
      {error && (
        <div role="alert" className="flex items-center gap-3 border-b border-line bg-surface px-3 py-1.5">
          <span className="flex-1">{error}</span>
          <button type="button" className="btn h-7" onClick={() => setError(null)}>Dismiss</button>
        </div>
      )}
      <div className="flex min-h-0 flex-1">
        <Palette tool={tool} onTool={setTool} onPlace={place} />
        <div className="relative flex min-w-0 flex-1 flex-col">
          {deleted.notice && <div className="absolute inset-x-0 top-10 z-30 flex justify-center">{deleted.notice}</div>}
          <div className="flex h-9 items-center justify-center gap-2 text-xs">
            {previewState === 'filled' ? <span className="text-muted">Paste or drop a screenshot to draw on top of it.</span> : (
              <>
                <span role="status" className="font-medium">Previewing: {STATE_LABELS[previewState]}</span>
                <button type="button" className="btn h-6 text-xs" onClick={() => { setPicked('filled'); focus('[data-testid="canvas"]') }}>Back to filled</button>
              </>
            )}
          </div>
          <Canvas
            screen={screen} catalog={catalog} tool={tool} onTool={setTool} selectedId={selectedId} onSelect={select}
            previewState={previewState} slowMessage={effectiveStandard(standard, screen).slowMessage}
            causeIds={previewState === 'filled' ? [] : current?.elementIds ?? []} causeLabel={STATE_LABELS[previewState]} onDeleted={deleted.announce}
          />
        </div>
        <aside aria-label="States and selection" className="flex w-80 shrink-0 flex-col border-l border-line bg-surface xl:w-96">
          <div role="tablist" className="flex border-b border-line">
            <button type="button" role="tab" aria-selected={shownTab === 'states'} className={tabClass(shownTab === 'states')} onClick={() => setTab('states')}>States</button>
            <button type="button" role="tab" aria-selected={shownTab === 'selection'} disabled={!element} className={tabClass(shownTab === 'selection')} onClick={() => setTab('selection')}>Selection</button>
          </div>
          <div role="tabpanel" className="min-h-0 flex-1 overflow-y-auto">
            {/* Stays mounted so half-written decisions survive a look at the selection. */}
            <div hidden={shownTab !== 'states'}><StatesPanel screen={screen} previewState={previewState} onPreview={setPicked} onSelectElement={(id) => select(id, true)} /></div>
            {shownTab === 'selection' && element && <SelectionPanel key={element.id} screen={screen} element={element} onDeleted={(name) => { select(null); deleted.announce(name); focus('[data-testid="canvas"]') }} />}
          </div>
        </aside>
      </div>
    </div>
  )
}
