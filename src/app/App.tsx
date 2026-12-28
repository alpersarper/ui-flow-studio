import { BoardView } from '@/board'
import { ScreenEditor } from '@/editor'
import { PacketView } from '@/packet'
import { PlayerView } from '@/player'
import { useProjectStore, useSaveStatus, useUiStore } from '@/store'
import { TopBar } from './TopBar'

export function App() {
  const loading = useSaveStatus((s) => s.status === 'loading')
  const { view, editingScreenId } = useUiStore()
  const editingExists = useProjectStore((s) => s.project.screens.some((x) => x.id === editingScreenId))
  if (loading) return null

  return (
    <div className="flex h-full flex-col">
      <TopBar />
      <main className="relative min-h-0 flex-1">
        {view === 'play' ? <PlayerView />
          : view === 'packet' ? <PacketView />
          : editingScreenId && editingExists ? <ScreenEditor key={editingScreenId} screenId={editingScreenId} />
          : <BoardView />}
      </main>
    </div>
  )
}
