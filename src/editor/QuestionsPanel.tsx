import { useState } from 'react'
import { screenQuestions } from '@/core'
import type { Rect, Screen } from '@/model'
import { newId, useProjectStore } from '@/store'
import { rectOf } from './geometry'

/** The note, or component note, each open question was written in. */
export const openQuestions = (screen: Screen) =>
  screen.elements.flatMap((e) => screenQuestions({ ...screen, elements: [e] }).map((text) => ({ text, elementId: e.id })))

/** First place from the top right where a new note covers nothing. */
function freeSpot(screen: Screen): Rect {
  const { width, height } = screen.size
  const size = { width: Math.min(240, width), height: Math.min(104, height) }
  const taken = screen.elements.map(rectOf)
  for (let y = 16; y + size.height <= height; y += 24) {
    for (let x = width - size.width - 16; x >= 0; x -= 24) {
      if (!taken.some((r) => r.x < x + size.width && x < r.x + r.width && r.y < y + size.height && y < r.y + r.height)) return { x, y, ...size }
    }
  }
  return { x: 0, y: 0, ...size }
}

export function QuestionsPanel({ screen, onSelect }: { screen: Screen; onSelect(elementId: string): void }) {
  const [text, setText] = useState('')
  const questions = openQuestions(screen)

  const add = () => {
    const words = text.trim().replace(/[.!:;,\s]+$/, '')
    if (!words) return
    const question = words.endsWith('?') ? words : `${words}?`
    useProjectStore.getState().addElement(screen.id, { kind: 'note', id: newId(), text: question, rect: freeSpot(screen) })
    setText('')
  }

  return (
    <section aria-label="Questions only your team can answer" className="space-y-2 border-b border-line pb-3">
      <h3 className="font-semibold">Questions only your team can answer</h3>
      <p className="text-xs text-muted">The list below covers what any screen needs. Add what is special here, such as an expired link. Remove the question mark once it is answered.</p>
      {questions.length > 0 && (
        <ul className="space-y-1">
          {questions.map((q, i) => (
            <li key={`${q.elementId}-${i}`}>
              <button type="button" onClick={() => onSelect(q.elementId)} className="flex w-full gap-2 rounded-md border border-dashed border-undecided bg-undecided-soft px-2 py-1.5 text-left text-xs text-undecided">
                <span aria-hidden className="font-bold">?</span><span className="min-w-0 break-words">{q.text}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <form className="flex gap-1.5" onSubmit={(e) => { e.preventDefault(); add() }}>
        <input aria-label="Add a question" placeholder="Add a question" className="field min-w-0 flex-1 text-xs" value={text} onChange={(e) => setText(e.target.value)} />
        <button type="submit" className="btn" disabled={!text.trim()}>Add</button>
      </form>
    </section>
  )
}
