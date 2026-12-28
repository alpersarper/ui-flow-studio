import { Trash2 } from 'lucide-react'
import { effectiveTraits } from '@/core'
import { INTENTS, TRAITS, type ComponentElement, type Intent, type Screen, type ScreenElement, type Trait } from '@/model'
import { useProjectStore } from '@/store'
import { CommitInput, CommitTextarea } from '@/ui/CommitField'
import { elementName } from './elements'

const INTENT_LABELS: Record<Intent, string> = { existing: 'Exists already', new: 'New', change: 'Changes', remove: 'Removed' }
const TRAIT_LABELS: Record<Trait, string> = {
  'loads-data': 'Loads data', collection: 'Shows a list of items', filterable: 'Filters or searches', mutates: 'Sends a change to the server',
  destructive: 'Can be destructive', 'user-input': 'Takes user input', permissioned: 'Needs permission', record: 'Shows one record', 'long-content': 'Can hold very long content',
}

interface Props {
  screen: Screen
  element: ScreenElement
  onDeleted(name: string): void
}

export function SelectionPanel({ screen, element, onDeleted }: Props) {
  const { updateElement, removeElement } = useProjectStore.getState()
  return (
    <div className="space-y-4 p-3">
      {element.kind === 'component' && <ComponentFields screen={screen} element={element} />}
      {element.kind === 'note' && (
        <label className="block text-xs font-semibold">
          Note text
          <CommitTextarea rows={5} className="field mt-1 text-sm font-normal" value={element.text} onCommit={(text) => updateElement(screen.id, element.id, { text })} />
        </label>
      )}
      {element.kind === 'pen' && <p className="text-muted">A pen stroke. Drag it, or nudge it with the arrow keys.</p>}
      <button type="button" className="btn" onClick={() => { removeElement(screen.id, element.id); onDeleted(elementName(element)) }}><Trash2 size={15} aria-hidden />Delete</button>
    </div>
  )
}

function ComponentFields({ screen, element }: { screen: Screen; element: ComponentElement }) {
  const project = useProjectStore((s) => s.project)
  const { updateElement, addLink, updateLink, removeLink } = useProjectStore.getState()
  const component = project.catalog.components.find((c) => c.id === element.componentId)
  const traits = effectiveTraits(element, project.catalog)
  const defaults = component?.traits ?? []
  const links = project.links.filter((l) => l.sourceElementId === element.id)
  const targets = project.screens.filter((s) => s.id !== screen.id && !links.some((l) => l.targetScreenId === s.id))
  const update = (patch: Partial<ComponentElement>) => updateElement(screen.id, element.id, patch)

  const toggle = (trait: Trait, on: boolean) => {
    const next = TRAITS.filter((t) => (t === trait ? on : traits.includes(t)))
    const same = next.length === defaults.length && next.every((t) => defaults.includes(t))
    update({ traits: same ? undefined : next })
  }

  return (
    <>
      <div>
        <p className="mb-1 text-xs text-muted">{component?.name}</p>
        <label className="block text-xs font-semibold">
          Label
          <CommitInput className="field mt-1 text-sm font-normal" value={element.label} onCommit={(label) => { if (label.trim() && label.trim() !== element.label) update({ label: label.trim() }) }} />
        </label>
      </div>
      <fieldset>
        <legend className="mb-1 text-xs font-semibold">In this feature</legend>
        <div className="grid grid-cols-2 gap-1">
          {INTENTS.map((intent) => (
            <label key={intent} className="flex items-center gap-1.5 text-xs">
              <input type="radio" name="intent" checked={element.intent === intent} onChange={() => update({ intent })} />{INTENT_LABELS[intent]}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="block text-xs font-semibold">
        Note
        <CommitTextarea rows={2} className="field mt-1 text-sm font-normal" value={element.note} onCommit={(note) => update({ note })} />
      </label>
      <fieldset>
        <legend className="mb-1 text-xs font-semibold">What it does{element.traits ? ' (changed for this one)' : ''}</legend>
        <div className="space-y-1">
          {TRAITS.map((t) => (
            <label key={t} className="flex items-center gap-2 text-xs">
              <input type="checkbox" checked={traits.includes(t)} onChange={(e) => toggle(t, e.target.checked)} />{TRAIT_LABELS[t]}
            </label>
          ))}
        </div>
        {element.traits && <button type="button" className="btn mt-1.5 h-7 text-xs" onClick={() => update({ traits: undefined })}>Reset to catalog default</button>}
      </fieldset>
      <section aria-label="Links from this element" className="space-y-2">
        <h3 className="text-xs font-semibold">Links from here</h3>
        {links.map((link) => {
          const target = project.screens.find((s) => s.id === link.targetScreenId)?.name
          return (
            <div key={link.id} className="flex items-end gap-1.5">
              <label className="min-w-0 flex-1 text-xs">
                <span className="block truncate">To {target}, when</span>
                <CommitInput className="field mt-0.5" placeholder="e.g. row clicked" value={link.condition} onCommit={(condition) => {
                  if (useProjectStore.getState().project.links.some((l) => l.id === link.id)) updateLink(link.id, { condition })
                }} />
              </label>
              <button type="button" className="btn px-2" aria-label={`Delete link to ${target}`} onClick={() => removeLink(link.id)}><Trash2 size={14} /></button>
            </div>
          )
        })}
        {targets.length > 0 ? (
          <select
            className="field" aria-label="Link to" value=""
            onChange={(e) => addLink({ sourceScreenId: screen.id, sourceElementId: element.id, targetScreenId: e.target.value })}
          >
            <option value="" disabled>Link to...</option>
            {targets.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        ) : !links.length && <p className="text-xs text-muted">Add another screen to link to it.</p>}
      </section>
    </>
  )
}
