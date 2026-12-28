import { get, set } from 'idb-keyval'
import { create } from 'zustand'
import { projectSchema, type Project } from '@/model'
import { useProjectStore } from './project-store'

const KEY = 'ui-flow-studio:project'
const SAVE_DELAY_MS = 400

export type SaveStatus = 'loading' | 'saved' | 'saving' | 'failed'
export const useSaveStatus = create<{ status: SaveStatus }>(() => ({ status: 'loading' }))
const setStatus = (status: SaveStatus) => useSaveStatus.setState({ status })

/** Loads the saved project, then saves every change. Falls back when nothing usable is stored. */
export async function startPersistence(fallback: () => Project): Promise<void> {
  try {
    const stored = await get(KEY)
    const parsed = stored === undefined ? null : projectSchema.safeParse(stored)
    if (parsed && !parsed.success) await set(`${KEY}:unreadable`, stored) // never overwrite work we could not read
    useProjectStore.getState().loadProject(parsed?.success ? parsed.data : fallback())
    setStatus('saved')
  } catch {
    useProjectStore.getState().loadProject(fallback())
    setStatus('failed')
  }

  let timer: ReturnType<typeof setTimeout> | undefined
  const save = async () => {
    timer = undefined
    const project = useProjectStore.getState().project
    try {
      await set(KEY, project)
      if (!timer) setStatus('saved')
    } catch {
      setStatus('failed')
    }
  }
  useProjectStore.subscribe((state, previous) => {
    if (state.project === previous.project) return
    setStatus('saving')
    clearTimeout(timer)
    timer = setTimeout(save, SAVE_DELAY_MS)
  })
  // Do not lose the last edit when the tab closes inside the delay.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && timer) {
      clearTimeout(timer)
      void save()
    }
  })
}
