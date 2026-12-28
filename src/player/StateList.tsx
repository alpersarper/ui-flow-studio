import { Check, CircleDashed, MinusCircle } from 'lucide-react'
import { STATE_LABELS } from '@/core'
import type { Player } from './usePlayer'

const STATUS = {
  missing: { icon: CircleDashed, text: 'Undecided', color: 'text-undecided' },
  standard: { icon: Check, text: 'Standard', color: 'text-decided' },
  custom: { icon: Check, text: 'Custom', color: 'text-decided' },
  skipped: { icon: MinusCircle, text: 'Skipped', color: 'text-skipped' },
}

export function StateList({ player }: { player: Player }) {
  const { requirements, state, dispatch } = player
  return (
    <section className="p-3" aria-labelledby="walk">
      <h2 id="walk" className="font-semibold">Walk every state</h2>
      {!requirements.length && <p className="text-muted">Nothing is placed on this screen.</p>}
      <ul className="mt-1">
        {requirements.map((r) => {
          const s = r.previous ? { ...STATUS.missing, text: 'Check again' } : STATUS[r.status]
          const pinned = state.pinned === r.kind
          return (
            <li key={r.kind}>
              <button type="button" aria-pressed={pinned} onClick={() => dispatch({ type: 'pin', state: pinned ? null : r.kind })} className={`flex w-full items-center gap-2 rounded px-1.5 py-1 text-left ${pinned ? 'bg-accent-soft' : 'hover:bg-sunken'}`}>
                <s.icon size={14} className={`shrink-0 ${s.color}`} aria-hidden />
                <span className="min-w-0 flex-1 truncate">{STATE_LABELS[r.kind]}</span>
                <span className={`text-xs ${s.color}`}>{s.text}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
