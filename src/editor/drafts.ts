import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

export type DraftForm = 'custom' | 'skipped'
type Draft = Partial<Record<DraftForm, string>>

/** Half-written decisions. Survive leaving the editor and a reload; cleared only by saving or discarding. */
export const useDrafts = create<Record<string, Draft>>()(persist(() => ({}), { name: 'ui-flow-studio:drafts', storage: createJSONStorage(() => sessionStorage) }))

export const writeDraft = (key: string, form: DraftForm, text: string) => useDrafts.setState((all) => ({ [key]: { ...all[key], [form]: text } }))

export function clearDraft(key: string, form: DraftForm) {
  useDrafts.setState((all) => {
    const { [form]: _, ...rest } = all[key] ?? {}
    return { [key]: rest }
  })
}
