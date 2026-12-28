import { del, get, set } from 'idb-keyval'
import { create } from 'zustand'
import { projectSchema, type Project } from '@/model'
import { useProjectStore } from './project-store'

const KEY = 'ui-flow-studio:project'
const UNREADABLE_KEY = `${KEY}:unreadable`
const SAVE_DELAY_MS = 150

/** 'conflict' = another tab saved after this one loaded. This tab stops saving so it cannot overwrite that work. */
export type SaveStatus = 'loading' | 'saved' | 'saving' | 'failed' | 'conflict'
export const useSaveStatus = create<{
  status: SaveStatus
  /** A stored project this version could not read. Kept until the user discards it. */
  unreadable: unknown
}>(() => ({ status: 'loading', unreadable: undefined }))
const setStatus = (status: SaveStatus) => useSaveStatus.setState({ status })

export async function discardUnreadable() {
  await del(UNREADABLE_KEY)
  useSaveStatus.setState({ unreadable: undefined })
}

/** Loads the saved project, then saves every change. Falls back when nothing usable is stored. */
export async function startPersistence(fallback: () => Project): Promise<void> {
  const { startWith } = useProjectStore.getState()
  try {
    const stored = await get(KEY)
    const parsed = stored === undefined ? null : projectSchema.safeParse(stored)
    if (parsed && !parsed.success) await set(UNREADABLE_KEY, stored)
    useSaveStatus.setState({ unreadable: await get(UNREADABLE_KEY) })
    startWith(parsed?.success ? parsed.data : fallback())
    setStatus('saved')
  } catch {
    startWith(fallback())
    setStatus('failed')
  }

  const otherTabs = new BroadcastChannel(KEY)
  let timer: ReturnType<typeof setTimeout> | undefined
  let writing = 0
  const conflicted = () => useSaveStatus.getState().status === 'conflict'

  otherTabs.onmessage = () => {
    clearTimeout(timer)
    timer = undefined
    setStatus('conflict')
  }
  const save = async () => {
    timer = undefined
    writing++
    try {
      await set(KEY, useProjectStore.getState().project)
      otherTabs.postMessage('saved')
      if (!timer && writing === 1 && !conflicted()) setStatus('saved')
    } catch {
      if (!conflicted()) setStatus('failed')
    } finally {
      writing--
    }
  }
  useProjectStore.subscribe((state, previous) => {
    if (state.project === previous.project || conflicted()) return
    setStatus('saving')
    clearTimeout(timer)
    timer = setTimeout(save, SAVE_DELAY_MS)
  })
  // A write started while the page goes away is not guaranteed to finish, so ask the user to wait.
  window.addEventListener('beforeunload', (event) => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur() // commits a half-typed field
    if (!timer && !writing) return
    if (timer) {
      clearTimeout(timer)
      void save()
    }
    event.preventDefault()
  })
}
