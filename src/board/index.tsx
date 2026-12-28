import '@xyflow/react/dist/style.css'
import {
  Controls, MarkerType, Panel, ReactFlow, ReactFlowProvider, useNodesInitialized, useReactFlow,
  type Edge, type EdgeChangeset, type NodeChangeset, type Viewport,
} from '@xyflow/react'
import { ImagePlus, Plus, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { imageFiles, readScreenshot } from '@/editor/image'
import { openEditor } from '@/editor/focus'
import { isTyping } from '@/editor/typing'
import type { Link, Screen } from '@/model'
import { sampleProject } from '@/sample'
import { useProjectStore } from '@/store'
import { LinkPanel } from './LinkPanel'
import { ScreenNode, SCREEN_HANDLE, type ScreenNodeType } from './ScreenNode'

const nodeTypes = { screen: ScreenNode }
/** The board is unmounted while a screen is edited; keep the user's place. */
let lastViewport: Viewport | undefined

// The store owns ids and positions; React Flow owns selection, measured sizes and the drag in progress.
function toNodes(screens: Screen[], previous: ScreenNodeType[]): ScreenNodeType[] {
  return screens.map((screen) => {
    const old = previous.find((n) => n.id === screen.id)
    const position = old?.dragging ? old.position : screen.position
    return { ...old, id: screen.id, type: 'screen', data: {}, position, ariaLabel: `Screen ${screen.name}` }
  })
}

const toEdges = (links: Link[], previous: Edge[]): Edge[] => links.map((link) => ({
  id: link.id, source: link.sourceScreenId, target: link.targetScreenId,
  sourceHandle: link.sourceElementId ?? SCREEN_HANDLE,
  label: link.condition || undefined, selected: previous.find((e) => e.id === link.id)?.selected,
  markerEnd: { type: MarkerType.ArrowClosed, width: 18, height: 18 },
  interactionWidth: 24, labelBgPadding: [6, 4], labelBgBorderRadius: 4,
}))

export function BoardView() {
  return <ReactFlowProvider><Board /></ReactFlowProvider>
}

function Board() {
  const project = useProjectStore((s) => s.project)
  const { addScreen, addLink, removeScreen, removeLink, updateScreen, loadProject, undo } = useProjectStore.getState()
  const flow = useReactFlow()
  // Filled from the first render, so the initial fit sees every screen.
  const [nodes, setNodes] = useState(() => toNodes(project.screens, []))
  const [edges, setEdges] = useState(() => toEdges(project.links, []))
  const [error, setError] = useState<string | null>(null)
  /** `after` = the project right after the deletion; the message goes away once something else changes. */
  const [deleted, setDeleted] = useState<{ name: string; after: unknown } | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  /** A just-added screen, selected and brought into view once it exists. */
  const added = useRef<string | null>(null)
  useEffect(() => {
    const select = added.current
    added.current = null
    setNodes((previous) => {
      const next = toNodes(project.screens, previous)
      return select ? next.map((n) => ({ ...n, selected: n.id === select })) : next
    })
  }, [project.screens])
  useEffect(() => setEdges((previous) => toEdges(project.links, previous)), [project.links])

  // First visit fits everything; coming back from the editor restores the view.
  const measured = useNodesInitialized()
  const placed = useRef(lastViewport !== undefined)
  useEffect(() => {
    if (!measured || placed.current) return
    placed.current = true
    void flow.fitView({ padding: 0.2, maxZoom: 1 })
  }, [measured, flow])
  useEffect(() => () => { if (placed.current) lastViewport = flow.getViewport() }, [])

  // A different project (sample, new, opened file) deserves a fresh fit, as soon as its nodes are measured.
  const projectId = useRef(project.id)
  useEffect(() => {
    if (projectId.current === project.id) return
    projectId.current = project.id
    placed.current = false
  }, [project.id])

  const selectedNode = nodes.find((n) => n.selected)
  const selectedLink = project.links.find((l) => edges.some((e) => e.selected && e.id === l.id))

  const deleteSelected = () => {
    let name: string
    if (selectedLink) {
      name = 'link'
      removeLink(selectedLink.id)
    } else if (selectedNode) {
      name = project.screens.find((s) => s.id === selectedNode.id)?.name ?? 'screen'
      removeScreen(selectedNode.id)
    } else return
    setDeleted({ name, after: useProjectStore.getState().project })
  }
  useEffect(() => {
    if (!deleted) return
    const timer = setTimeout(() => setDeleted(null), 6000)
    return () => clearTimeout(timer)
  }, [deleted])

  const reveal = (id: string) => {
    added.current = id
    placed.current = false
  }
  const newScreen = () => {
    const id = addScreen()
    reveal(id)
  }
  const addImages = async (files: File[]) => {
    for (const file of files) {
      try {
        reveal(addScreen(await readScreenshot(file)))
        setError(null)
      } catch (e) {
        setError(e instanceof Error ? e.message : 'The image could not be used.')
      }
    }
  }

  const handlers = useRef({ deleteSelected, addImages })
  handlers.current = { deleteSelected, addImages }
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const images = imageFiles(e.clipboardData)
      if (!images.length) return
      e.preventDefault()
      void handlers.current.addImages(images)
    }
    const onKey = (e: KeyboardEvent) => {
      if ((e.key !== 'Delete' && e.key !== 'Backspace') || isTyping(e.target)) return
      e.preventDefault()
      handlers.current.deleteSelected()
    }
    window.addEventListener('paste', onPaste)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('paste', onPaste)
      window.removeEventListener('keydown', onKey)
    }
  }, [])

  /** Saves positions that differ from the store, after a drag or after moving a node with the arrow keys. */
  const commitPositions = (moved: ScreenNodeType[]) => {
    for (const node of moved) {
      const stored = useProjectStore.getState().project.screens.find((s) => s.id === node.id)?.position
      if (stored && (stored.x !== node.position.x || stored.y !== node.position.y)) updateScreen(node.id, { position: { x: node.position.x, y: node.position.y } })
    }
  }

  return (
    <div
      className="relative h-full"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault()
        const files = [...e.dataTransfer.files]
        if (files.length) void addImages(files)
      }}
      onKeyUp={(e) => { if (e.key.startsWith('Arrow') && !isTyping(e.target)) commitPositions(nodes.filter((n) => n.selected)) }}
    >
      <ReactFlow<ScreenNodeType, Edge>
        nodes={nodes} edges={edges} nodeTypes={nodeTypes}
        onNodesChange={(changes: NodeChangeset<ScreenNodeType>) => setNodes((all) => changes.applyTo(all))}
        onEdgesChange={(changes: EdgeChangeset<Edge>) => setEdges((all) => changes.applyTo(all))}
        onNodeDragStop={(_, node) => commitPositions([node])}
        onNodeDoubleClick={(_, node) => openEditor(node.id)}
        onConnect={({ source, target, sourceHandle }) => {
          addLink({ sourceScreenId: source, sourceElementId: sourceHandle && sourceHandle !== SCREEN_HANDLE ? sourceHandle : null, targetScreenId: target })
        }}
        isValidConnection={(c) => c.source !== c.target}
        deleteKeyCode={null} multiSelectionKeyCode={null} selectionKeyCode={null} zoomOnDoubleClick={false}
        defaultViewport={lastViewport} fitViewOptions={{ padding: 0.2, maxZoom: 1 }} minZoom={0.15}
      >
        <Controls showInteractive={false} className="m-3!" />
        <Panel position="top-left" className="m-3! flex items-center gap-2">
          <button type="button" className="btn-primary shadow-sm" onClick={newScreen}><Plus size={15} aria-hidden />Add screen</button>
          <button type="button" className="btn shadow-sm" onClick={() => fileRef.current?.click()}><ImagePlus size={15} aria-hidden />Add screenshots</button>
          <span className="text-xs text-muted">or paste an image</span>
          {(selectedNode || selectedLink) && (
            <button type="button" className="btn shadow-sm" onClick={deleteSelected}><Trash2 size={15} aria-hidden />Delete {selectedLink ? 'link' : 'screen'}</button>
          )}
        </Panel>
        {selectedLink && <Panel position="bottom-center" className="mb-4!"><LinkPanel key={selectedLink.id} link={selectedLink} onDelete={deleteSelected} /></Panel>}
        <Panel position="top-center" className="mt-12! space-y-2">
          {error && (
            <div role="alert" className="flex items-center gap-3 rounded-lg border border-line bg-surface px-3 py-2 shadow-md">
              {error}<button type="button" className="btn h-7" onClick={() => setError(null)}>Dismiss</button>
            </div>
          )}
          {deleted && deleted.after === project && (
            <div role="status" className="flex items-center gap-3 rounded-lg border border-line bg-surface px-3 py-2 shadow-md">
              Deleted {deleted.name}.<button type="button" className="btn h-7" onClick={() => { undo(); setDeleted(null) }}>Undo</button>
            </div>
          )}
        </Panel>
      </ReactFlow>
      <input
        ref={fileRef} type="file" accept="image/*" multiple hidden data-testid="board-images"
        onChange={(e) => { const files = [...(e.target.files ?? [])]; e.target.value = ''; void addImages(files) }}
      />
      {project.screens.length === 0 && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="pointer-events-auto max-w-md rounded-xl border border-line bg-surface p-6 text-center shadow-sm">
            <h2 className="text-lg font-semibold">Start with one screen</h2>
            <p className="mt-1 text-muted">Draw it roughly, or paste a screenshot. The states you still have to decide show up as you go.</p>
            <div className="mt-4 flex justify-center gap-2">
              <button type="button" className="btn-primary" onClick={newScreen}>Add your first screen</button>
              <button type="button" className="btn" onClick={() => loadProject(sampleProject())}>Load sample</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
