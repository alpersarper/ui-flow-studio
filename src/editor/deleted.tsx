import { useEffect, useState } from 'react'
import { useProjectStore } from '@/store'

/** "Deleted X. Undo" for the board and the editor. It goes away once anything else changes. */
export function useDeletedNotice() {
  const project = useProjectStore((s) => s.project)
  const [deleted, setDeleted] = useState<{ name: string; after: unknown } | null>(null)
  useEffect(() => {
    if (!deleted) return
    const timer = setTimeout(() => setDeleted(null), 6000)
    return () => clearTimeout(timer)
  }, [deleted])

  return {
    /** Call right after the deletion. */
    announce: (name: string) => setDeleted({ name, after: useProjectStore.getState().project }),
    notice: deleted && deleted.after === project && (
      <div role="status" className="flex items-center gap-3 rounded-lg border border-line bg-surface px-3 py-2 shadow-md">
        Deleted {deleted.name}.<button type="button" className="btn h-7" onClick={() => { useProjectStore.getState().undo(); setDeleted(null) }}>Undo</button>
      </div>
    ),
  }
}
