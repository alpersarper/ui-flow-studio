import { create } from 'zustand'

export type DraftForm = 'custom' | 'skipped'
type Draft = Partial<Record<DraftForm, string>>

/** Half-written decisions. Outlives the editor; cleared only by saving or discarding. */
export const useDrafts = create<Record<string, Draft>>(() => ({}))

export const writeDraft = (key: string, form: DraftForm, text: string) => useDrafts.setState((all) => ({ [key]: { ...all[key], [form]: text } }))

export function clearDraft(key: string, form: DraftForm) {
  useDrafts.setState((all) => {
    const { [form]: _, ...rest } = all[key] ?? {}
    return { [key]: rest }
  })
}
