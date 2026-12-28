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
  /** Stored projects this version could not read. Kept until the user discards them. */
  unreadable: unknown[]
}>(() => ({ status: 'loading', unreadable: [] }))
const setStatus = (status: SaveStatus) => useSaveStatus.setState({ status })

export async function discardUnreadable() {
  await del(UNREADABLE_KEY)
  useSaveStatus.setState({ unreadable: [] })
}

/** The project in memory differs from the stored one. */
let unsaved = false

/** The user chose the stored version, so leaving needs no warning. */
export function reloadStored() {
  unsaved = false
  window.location.reload()
}

/** Loads the saved project, then saves every change. Falls back when nothing usable is stored. */
export async function startPersistence(fallback: () => Project): Promise<void> {
  const { startWith } = useProjectStore.getState()
  try {
    const stored = await get(KEY)
    const parsed = stored === undefined ? null : projectSchema.safeParse(stored)
    const kept = [(await get(UNREADABLE_KEY)) ?? []].flat()
    if (parsed && !parsed.success) await set(UNREADABLE_KEY, [...kept, stored])
    useSaveStatus.setState({ unreadable: parsed && !parsed.success ? [...kept, stored] : kept })
    startWith(parsed?.success ? parsed.data : fallback())
    // Store the sample too: its id has to stay the same after a reload.
    if (!parsed?.success) await set(KEY, useProjectStore.getState().project)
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
    const { project } = useProjectStore.getState()
    try {
      await set(KEY, project)
      if (project === useProjectStore.getState().project) unsaved = false
      otherTabs.postMessage('saved')
      if (!timer && writing === 1 && !conflicted()) setStatus('saved')
    } catch {
      if (!conflicted()) setStatus('failed')
    } finally {
      writing--
    }
  }
  useProjectStore.subscribe((state, previous) => {
    if (state.project === previous.project) return
    unsaved = true
    if (conflicted()) return
    setStatus('saving')
    clearTimeout(timer)
    timer = setTimeout(save, SAVE_DELAY_MS)
  })
  // A write started while the page goes away is not guaranteed to finish, so ask the user to wait.
  window.addEventListener('beforeunload', (event) => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur() // commits a half-typed field
    if (!unsaved) return
    if (timer) {
      clearTimeout(timer)
      void save()
    }
    event.preventDefault()
  })
}
