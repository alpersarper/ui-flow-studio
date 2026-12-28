import { FilePlus2, FolderOpen, Redo2, Save, Undo2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { projectCoverage } from '@/core'
import { projectSchema } from '@/model'
import { sampleProject } from '@/sample'
import { emptyProject, useProjectStore, useSaveStatus, useUiStore, type View } from '@/store'
import { CommitInput } from '@/ui/CommitField'
import { downloadBlob, slug } from './download'

const VIEWS: { id: View; label: string }[] = [{ id: 'board', label: 'Board' }, { id: 'play', label: 'Play' }, { id: 'packet', label: 'Packet' }]
const SAVE_LABEL = { loading: '', saved: 'Saved in this browser', saving: 'Saving', failed: 'Not saved. Download the project to keep it.' }

export function TopBar() {
  const { project, past, future, undo, redo, loadProject, updateProject } = useProjectStore()
  const { view, setView } = useUiStore()
  const status = useSaveStatus((s) => s.status)
  const fileRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)
  const coverage = projectCoverage(project)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && e.target.closest('input, textarea, select, [contenteditable]')
      if (typing || !(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'z') return
      e.preventDefault()
      if (e.shiftKey) redo()
      else undo()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [undo, redo])

  const open = async (file: File) => {
    try {
      const result = projectSchema.safeParse(JSON.parse(await file.text()))
      if (!result.success) {
        const issue = result.error.issues[0]
        return setError(`${file.name} is not a usable project: ${issue?.path.join('.') || 'file'}: ${issue?.message}`)
      }
      setError(null)
      loadProject(result.data)
      setView('board')
    } catch {
      setError(`${file.name} is not valid JSON.`)
    }
  }
  const replaceWith = (make: () => ReturnType<typeof emptyProject>) => {
    if (project.screens.length && !window.confirm('Replace the current project? Download it first if you want to keep it.')) return
    loadProject(make())
    setView('board')
  }

  return (
    <header className="z-20 border-b border-line bg-surface">
      <div className="flex h-12 items-center gap-3 px-3">
        <CommitInput
          aria-label="Feature name" className="w-56 min-w-0 rounded-md px-2 py-1 font-semibold hover:bg-sunken"
          value={project.name} onCommit={(name) => updateProject({ name: name.trim() || project.name })}
        />
        <nav aria-label="Views" className="flex rounded-md bg-sunken p-0.5">
          {VIEWS.map((v) => (
            <button
              key={v.id} type="button" aria-current={view === v.id ? 'page' : undefined} onClick={() => setView(v.id)}
              className={`rounded px-3 py-1 font-medium ${view === v.id ? 'bg-surface shadow-sm' : 'text-muted hover:text-ink'}`}
            >{v.label}</button>
          ))}
        </nav>
        {coverage.required > 0 && (
          <p data-testid="project-coverage" className={`truncate font-medium ${coverage.missing ? 'text-undecided' : 'text-decided'}`}>
            {coverage.missing ? `${coverage.missing} of ${coverage.required} states undecided` : `All ${coverage.required} states decided`}
          </p>
        )}
        <div className="ml-auto flex items-center gap-1.5">
          <span role="status" className={`mr-1 truncate text-xs ${status === 'failed' ? 'font-medium text-undecided' : 'text-muted'}`}>{SAVE_LABEL[status]}</span>
          <button type="button" className="btn px-2" aria-label="Undo" title="Undo" disabled={!past.length} onClick={undo}><Undo2 size={15} /></button>
          <button type="button" className="btn px-2" aria-label="Redo" title="Redo" disabled={!future.length} onClick={redo}><Redo2 size={15} /></button>
          <button type="button" className="btn" onClick={() => replaceWith(emptyProject)}><FilePlus2 size={15} />New</button>
          <button type="button" className="btn" onClick={() => replaceWith(sampleProject)}>Sample</button>
          <button type="button" className="btn" onClick={() => fileRef.current?.click()}><FolderOpen size={15} />Open</button>
          <button type="button" className="btn" onClick={() => downloadBlob(new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' }), `${slug(project.name)}.json`)}><Save size={15} />Download</button>
          <input
            ref={fileRef} type="file" accept="application/json,.json" hidden data-testid="open-project"
            onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void open(f) }}
          />
        </div>
      </div>
      {error && (
        <div role="alert" className="flex items-center gap-3 border-t border-line bg-undecided-soft px-4 py-2">
          <span className="min-w-0 flex-1">{error} Your current project is unchanged.</span>
          <button type="button" className="btn" onClick={() => setError(null)}>Dismiss</button>
        </div>
      )}
    </header>
  )
}
