import { create } from 'zustand'

export type View = 'board' | 'play' | 'packet'

interface UiStore {
  view: View
  /** Set = the screen editor covers the board. */
  editingScreenId: string | null
  setView(view: View): void
  editScreen(id: string | null): void
}

export const useUiStore = create<UiStore>((set) => ({
  view: 'board',
  editingScreenId: null,
  setView: (view) => set({ view, editingScreenId: null }),
  editScreen: (editingScreenId) => set({ view: 'board', editingScreenId }),
}))
