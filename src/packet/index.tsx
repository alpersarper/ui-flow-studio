import JSZip from 'jszip'
import { Copy, Download } from 'lucide-react'
import { useMemo, useState } from 'react'
import { downloadBlob, slug } from '@/app/download'
import { buildPacket, packetGaps, projectCoverage, type PacketFile } from '@/core'
import { useProjectStore, useUiStore } from '@/store'
import { CommitTextarea } from '@/ui/CommitField'

async function downloadPacket(name: string, files: PacketFile[]) {
  const zip = new JSZip()
  const root = `feature-${slug(name)}`
  for (const file of files) zip.file(`${root}/${file.path}`, file.content, { base64: file.mime !== undefined })
  downloadBlob(await zip.generateAsync({ type: 'blob' }), `${root}.zip`)
}

export function PacketView() {
  const project = useProjectStore((s) => s.project)
  const updateProject = useProjectStore((s) => s.updateProject)
  const setView = useUiStore((s) => s.setView)
  const files = useMemo(() => buildPacket(project), [project])
  const [path, setPath] = useState('spec.md')
  const [message, setMessage] = useState<{ text: string; failed: boolean } | null>(null)
  const file = files.find((f) => f.path === path) ?? files[0]!
  const { missing } = projectCoverage(project)
  const other = useMemo(() => packetGaps(project), [project])

  if (!project.screens.length) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
        <h2 className="text-base font-semibold">Nothing to pack yet</h2>
        <p className="text-muted">Add a screen on the board and place components on it. The packet is written from those.</p>
        <button type="button" className="btn-primary" onClick={() => setView('board')}>Go to the board</button>
      </div>
    )
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(file.content)
      setMessage({ text: `Copied ${file.path}`, failed: false })
    } catch {
      setMessage({ text: 'Could not copy. Select the text and copy it yourself.', failed: true })
    }
  }
  const download = async () => {
    try {
      await downloadPacket(project.name, files)
      setMessage(null)
    } catch {
      setMessage({ text: 'Could not create the zip. Copy the files one by one instead.', failed: true })
    }
  }
  const setOutOfScope = (value: string) => {
    const lines = value.split('\n').map((l) => l.trim()).filter(Boolean)
    if (lines.join('\n') !== project.outOfScope.join('\n')) updateProject({ outOfScope: lines })
  }

  return (
    <div className="flex h-full">
      <aside className="flex w-72 shrink-0 flex-col gap-4 overflow-auto border-r border-line bg-surface p-3">
        <label className="flex flex-col gap-1 font-medium">
          Goal
          <CommitTextarea className="field font-normal" rows={3} placeholder="What should this feature achieve?" value={project.goal} onCommit={(goal) => updateProject({ goal })} />
        </label>
        <label className="flex flex-col gap-1 font-medium">
          Out of scope, one per line
          <CommitTextarea className="field font-normal" rows={4} placeholder="What will not be built" value={project.outOfScope.join('\n')} onCommit={setOutOfScope} />
        </label>
        <nav aria-label="Packet files" className="flex flex-col gap-0.5">
          {files.map((f) => (
            <button
              key={f.path} type="button" aria-current={f.path === file.path ? 'true' : undefined}
              onClick={() => { setPath(f.path); setMessage(null) }}
              className={`rounded-md border-l-2 px-2 py-1 text-left font-mono text-xs ${f.path === file.path ? 'border-accent bg-accent-soft font-semibold' : 'border-transparent hover:bg-sunken'}`}
            >{f.path}</button>
          ))}
        </nav>
      </aside>
      <section aria-label={file.path} className="flex min-w-0 flex-1 flex-col">
        <div className="flex flex-wrap items-center gap-2 border-b border-line bg-surface px-4 py-2">
          <h2 className="mr-auto font-mono font-semibold">{file.path}</h2>
          <p role="status" className={`text-xs ${message?.failed ? 'font-medium' : 'text-muted'}`}>{message?.text}</p>
          {!file.mime && <button type="button" className="btn" onClick={() => void copy()}><Copy size={15} />Copy</button>}
          <button type="button" className="btn-primary" onClick={() => void download()}><Download size={15} />Download packet</button>
        </div>
        {missing + other > 0 && (
          <p className="border-b border-line bg-undecided-soft px-4 py-2 font-medium text-undecided">
            {[missing > 0 && `${missing} undecided ${missing === 1 ? 'state' : 'states'}`, other > 0 && `${other} other open ${other === 1 ? 'point' : 'points'}`].filter(Boolean).join(' and ')}. The packet lists them under "Open decisions" in spec.md.
          </p>
        )}
        {file.mime
          ? <div className="min-h-0 flex-1 overflow-auto p-4"><img src={`data:${file.mime};base64,${file.content}`} alt={`Screenshot ${file.path}`} className="max-w-full shadow-md" /></div>
          : <pre key={file.path} tabIndex={0} data-testid="packet-content" className="min-h-0 flex-1 overflow-auto bg-surface p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap break-words">{file.content}</pre>}
      </section>
    </div>
  )
}
