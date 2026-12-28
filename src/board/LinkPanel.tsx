import { Trash2 } from 'lucide-react'
import type { Link } from '@/model'
import { useProjectStore } from '@/store'
import { CommitInput } from '@/ui/CommitField'

export function LinkPanel({ link, autoFocus, onDelete }: { link: Link; autoFocus: boolean; onDelete(): void }) {
  const screens = useProjectStore((s) => s.project.screens)
  const source = screens.find((s) => s.id === link.sourceScreenId)
  const element = source?.elements.find((e) => e.id === link.sourceElementId)
  const from = element?.kind === 'component' ? `${element.label} on ${source?.name}` : `${source?.name} (whole screen)`
  return (
    <section aria-label="Selected link" className="flex w-[28rem] items-end gap-2 rounded-lg border border-line bg-surface p-3 shadow-md">
      <label className="min-w-0 flex-1 text-xs">
        <span className="block truncate font-semibold">{from} to {screens.find((s) => s.id === link.targetScreenId)?.name}</span>
        <CommitInput
          aria-label="Link condition" autoFocus={autoFocus} className="field mt-1 text-sm" placeholder="Condition, e.g. row clicked" value={link.condition}
          onCommit={(condition) => {
            const store = useProjectStore.getState()
            if (store.project.links.some((l) => l.id === link.id)) store.updateLink(link.id, { condition })
          }}
        />
      </label>
      <button type="button" className="btn" onClick={onDelete}><Trash2 size={14} aria-hidden />Delete link</button>
    </section>
  )
}
