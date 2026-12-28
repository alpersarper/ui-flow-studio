import { create } from 'zustand'
import type { StateKind } from '@/model'
import { useUiStore } from '@/store'

/** State the editor should show when it opens, e.g. after clicking a chip on the board. */
export const useEditorFocus = create<{ state: StateKind | null }>(() => ({ state: null }))

export function openEditor(screenId: string, state: StateKind | null = null) {
  useEditorFocus.setState({ state })
  useUiStore.getState().editScreen(screenId)
}

/** Set when the editor closes, so the board can put focus back on the screen's Edit button. */
export const returnFocus: { screenId: string | null } = { screenId: null }
