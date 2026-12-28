import { Download, MousePointer2, Pen, StickyNote, Upload, type LucideIcon } from 'lucide-react'
import { useRef, useState } from 'react'
import { downloadBlob, slug } from '@/app/download'
import { catalogSchema, type Archetype, type CatalogComponent } from '@/model'
import { projectCoverage } from '@/core'
import { useProjectStore } from '@/store'
import { catalogErrors } from './catalog-errors'

export type Tool = { type: 'select' } | { type: 'note' } | { type: 'pen' } | { type: 'place'; componentId: string }

const TOOLS: { type: 'select' | 'note' | 'pen'; label: string; key: string; icon: LucideIcon }[] = [
  { type: 'select', label: 'Select', key: 'V', icon: MousePointer2 },
  { type: 'note', label: 'Note', key: 'N', icon: StickyNote },
  { type: 'pen', label: 'Pen', key: 'P', icon: Pen },
]

const GROUPS: { name: string; archetypes: Archetype[] }[] = [
  { name: 'Data', archetypes: ['table', 'list', 'card', 'stat', 'chart'] },
  { name: 'Input', archetypes: ['form', 'input', 'select'] },
  { name: 'Actions', archetypes: ['button', 'dialog'] },
  { name: 'Layout', archetypes: ['tabs', 'text', 'nav'] },
]

interface Props {
  tool: Tool
  onTool(tool: Tool): void
  /** Keyboard activation places the component right away, since there is no pointer to draw with. */
  onPlace(component: CatalogComponent): void
}

export function Palette({ tool, onTool, onPlace }: Props) {
  const catalog = useProjectStore((s) => s.project.catalog)
  const setCatalog = useProjectStore((s) => s.setCatalog)
  const fileRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)
  const project = useProjectStore((s) => s.project)
  /** What the last import did to the scope; gone once anything else changes. */
  const [imported, setImported] = useState<{ text: string; after: unknown } | null>(null)

  const importFile = async (file: File) => {
    let json: unknown
    try {
      json = JSON.parse(await file.text())
    } catch {
      return setError(`${file.name} is not valid JSON.`)
    }
    const result = catalogSchema.safeParse(json)
    if (!result.success) {
      return setError(`${file.name} is not a usable catalog. ${catalogErrors(json, result.error.issues)}`)
    }
    const ids = result.data.components.map((c) => c.id)
    const duplicate = ids.find((id, i) => ids.indexOf(id) !== i)
    if (duplicate) return setError(`${file.name} uses the id "${duplicate}" twice.`)
    try {
      const before = projectCoverage(useProjectStore.getState().project).required
      setCatalog(result.data)
      const after = useProjectStore.getState().project
      const now = projectCoverage(after).required
      setImported({ text: now === before ? `Catalog imported. Still ${now} states.` : `Catalog imported. ${before} states before, ${now} now.`, after })
      setError(null)
      onTool({ type: 'select' })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The catalog could not be used.')
    }
  }

  return (
    <aside aria-label="Tools and components" className="flex w-52 shrink-0 flex-col overflow-y-auto border-r border-line bg-surface">
      <div className="grid grid-cols-3 gap-1 p-2">
        {TOOLS.map(({ type, label, key, icon: Icon }) => (
          <button
            key={type} type="button" aria-pressed={tool.type === type} aria-keyshortcuts={key} title={`${label} (${key})`} onClick={() => onTool({ type })}
            className={`flex flex-col items-center gap-0.5 rounded-md border py-1.5 text-xs font-medium ${tool.type === type ? 'border-accent bg-accent-soft' : 'border-line hover:bg-sunken'}`}
          >
            <Icon size={16} aria-hidden />
            <span>{label} <kbd aria-hidden className="font-mono text-muted">{key}</kbd></span>
          </button>
        ))}
      </div>
      <p className="px-3 pb-1 text-xs text-muted">Pick a component, then drag its box. A click uses the default size.</p>
      <div className="flex-1">
        {GROUPS.map((group) => {
          const items = catalog.components.filter((c) => group.archetypes.includes(c.archetype))
          if (!items.length) return null
          return (
            <section key={group.name} aria-label={group.name} className="px-2 py-1">
              <h3 className="px-1 text-xs font-semibold text-muted">{group.name}</h3>
              {items.map((c) => {
                const armed = tool.type === 'place' && tool.componentId === c.id
                return (
                  <button
                    key={c.id} type="button" aria-pressed={armed} title={c.description}
                    onClick={(e) => (e.detail === 0 ? onPlace(c) : onTool(armed ? { type: 'select' } : { type: 'place', componentId: c.id }))}
                    className={`block w-full truncate rounded-md border px-2 py-1 text-left ${armed ? 'border-accent bg-accent-soft font-medium' : 'border-transparent hover:bg-sunken'}`}
                  >{c.name}</button>
                )
              })}
            </section>
          )
        })}
      </div>
      <div className="border-t border-line p-2">
        <p className="truncate px-1 pb-1.5 text-xs text-muted">Catalog: {catalog.name}</p>
        <div className="flex gap-1">
          <button type="button" className="btn flex-1 justify-center px-1 text-xs" aria-label="Import catalog" onClick={() => fileRef.current?.click()}><Upload size={13} aria-hidden />Import</button>
          <button type="button" className="btn flex-1 justify-center px-1 text-xs" aria-label="Export catalog" onClick={() => downloadBlob(new Blob([JSON.stringify(catalog, null, 2)], { type: 'application/json' }), `${slug(catalog.name)}-catalog.json`)}><Download size={13} aria-hidden />Export</button>
        </div>
        <input
          ref={fileRef} type="file" accept="application/json,.json" hidden data-testid="import-catalog"
          onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void importFile(f) }}
        />
        {imported && imported.after === project && (
          <div role="status" className="mt-2 space-y-1 text-xs">
            <p className="font-medium">{imported.text}</p>
            <button type="button" className="btn h-7 text-xs" onClick={() => { useProjectStore.getState().undo(); setImported(null) }}>Undo import</button>
          </div>
        )}
        {error && <p role="alert" className="mt-2 text-xs break-words">{error}</p>}
      </div>
    </aside>
  )
}
