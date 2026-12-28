import { FilePlus2, FolderOpen, TriangleAlert, Redo2, Save, Undo2 } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { projectCoverage, screenQuestions } from '@/core'
import { projectSchema, type Project } from '@/model'
import { sampleProject } from '@/sample'
import { discardUnreadable, emptyProject, reloadStored, useProjectStore, useSaveStatus, useUiStore, type View } from '@/store'
import { CommitInput } from '@/ui/CommitField'
import { downloadBlob, slug } from './download'

const VIEWS: { id: View; label: string }[] = [{ id: 'board', label: 'Board' }, { id: 'play', label: 'Play' }, { id: 'packet', label: 'Packet' }]
const SAVE_LABEL = { loading: '', saved: 'Saved in this browser', saving: 'Saving', failed: 'Not saved. Download the project to keep it.', conflict: 'Not saving' }
const NOTICE_MS = 8000

function Banner({ children, alert = false }: { children: ReactNode; alert?: boolean }) {
  return <div role={alert ? 'alert' : 'status'} className="flex items-center gap-3 border-t border-line bg-sunken px-4 py-2">{children}</div>
}

export function TopBar() {
  const { project, past, future, undo, redo, loadProject, updateProject } = useProjectStore()
  const { view, setView } = useUiStore()
  const { status, unreadable } = useSaveStatus()
  const fileRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)
  /** Set right after the project was replaced, with a way back. */
  const [replaced, setReplaced] = useState<{ text: string; project: Project } | null>(null)
  const canRestore = replaced !== null && replaced.project === project
  const coverage = projectCoverage(project)
  const questions = project.screens.flatMap(screenQuestions).length

  useEffect(() => {
    if (!replaced) return
    const timer = setTimeout(() => setReplaced(null), NOTICE_MS)
    return () => clearTimeout(timer)
  }, [replaced])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && e.target.closest('input:not([type=radio], [type=checkbox], [type=range]), textarea, [contenteditable]')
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
      replaceWith(result.data, `Opened ${file.name}.`)
    } catch {
      setError(`${file.name} is not valid JSON.`)
    }
  }
  const replaceWith = (next: Project, text: string) => {
    setError(null)
    loadProject(next)
    // Read it back: loading may complete older files.
    setReplaced(project.screens.length ? { text, project: useProjectStore.getState().project } : null)
    setView('board')
  }
  const downloadProject = () => downloadBlob(new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' }), `${slug(project.name)}.json`)

  return (
    <header className="z-20 border-b border-line bg-surface">
      <div className="flex h-12 items-center gap-3 px-3">
        <CommitInput
          aria-label="Feature name" className="w-56 min-w-0 rounded-md px-2 py-1 font-semibold hover:bg-sunken"
          value={project.name} onCommit={(name) => { if (name.trim()) updateProject({ name: name.trim() }) }}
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
          <p data-testid="project-coverage" className={`truncate font-medium ${coverage.missing + questions ? 'text-undecided' : 'text-decided'}`}>
            {coverage.missing ? `${coverage.missing} of ${coverage.required} states undecided` : `All ${coverage.required} states decided`}{questions > 0 && `, ${questions} open ${questions === 1 ? 'question' : 'questions'}`}
          </p>
        )}
        <div className="ml-auto flex items-center gap-1.5">
          <span role="status" className={`mr-1 truncate text-xs ${status === 'failed' || status === 'conflict' ? 'font-medium text-ink' : 'text-muted'}`}>{(status === 'failed' || status === 'conflict') && <TriangleAlert size={13} className="mr-1 inline" aria-hidden />}{SAVE_LABEL[status]}</span>
          <button type="button" className="btn px-2" aria-label="Undo" title="Undo" disabled={!past.length} onClick={undo}><Undo2 size={15} /></button>
          <button type="button" className="btn px-2" aria-label="Redo" title="Redo" disabled={!future.length} onClick={redo}><Redo2 size={15} /></button>
          <button type="button" className="btn" onClick={() => replaceWith(emptyProject(project), 'Started a new feature.')}><FilePlus2 size={15} />New</button>
          <button type="button" className="btn" onClick={() => replaceWith(sampleProject(), 'Opened the sample.')}>Sample</button>
          <button type="button" className="btn" onClick={() => fileRef.current?.click()}><FolderOpen size={15} />Open</button>
          <button type="button" className="btn" onClick={downloadProject}><Save size={15} />Download</button>
          <input
            ref={fileRef} type="file" accept="application/json,.json" hidden data-testid="open-project"
            onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void open(f) }}
          />
        </div>
      </div>
      {status === 'conflict' && (
        <Banner alert>
          <span className="min-w-0 flex-1">This project was changed in another tab. This tab no longer saves, so that work is safe. Reload to continue from it, or download this copy first.</span>
          <button type="button" className="btn" onClick={downloadProject}>Download this copy</button>
          <button type="button" className="btn-primary" onClick={reloadStored}>Reload</button>
        </Banner>
      )}
      {unreadable.length > 0 && (
        <Banner alert>
          <span className="min-w-0 flex-1">{unreadable.length === 1 ? 'A saved project' : `${unreadable.length} saved projects`} could not be read by this version. Nothing was deleted.</span>
          <button type="button" className="btn" onClick={() => downloadBlob(new Blob([JSON.stringify(unreadable, null, 2)], { type: 'application/json' }), 'unreadable-projects.json')}>Download</button>
          <button type="button" className="btn" onClick={() => void discardUnreadable()}>Discard</button>
        </Banner>
      )}
      {error && (
        <Banner alert>
          <span className="min-w-0 flex-1">{error} Your current project is unchanged.</span>
          <button type="button" className="btn" onClick={() => setError(null)}>Dismiss</button>
        </Banner>
      )}
      {canRestore && (
        <Banner>
          <span>{replaced.text}</span>
          <button type="button" className="btn" onClick={() => { undo(); setReplaced(null) }}>Undo, back to the previous project</button>
        </Banner>
      )}
    </header>
  )
}
