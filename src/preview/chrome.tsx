import { X } from 'lucide-react'
import type { Archetype } from '@/model'
import { LONG, items } from './content'

export function ChromeBody({ archetype, label, height, long }: { archetype: Archetype; label: string; height: number; long: boolean }) {
  if (archetype === 'tabs') {
    return (
      <div className="flex h-full w-full items-stretch gap-4 overflow-hidden border-b border-line">
        {items(label, ['Overview', 'Activity', 'History']).map((t, i) => (
          <span key={i} className={`flex min-w-0 items-center truncate border-b-2 text-[13px] font-medium ${i === 0 ? 'border-ink' : 'border-transparent text-muted'}`}>{t}</span>
        ))}
      </div>
    )
  }
  if (archetype === 'nav') {
    return (
      <div className="flex h-full w-full flex-col gap-1 overflow-hidden rounded-lg border border-line bg-sunken p-2">
        {items(label, ['Home', 'Records', 'Reports', 'Team', 'Settings']).map((t, i) => (
          <span key={i} className={`shrink-0 truncate rounded-md px-2.5 py-1.5 text-[13px] font-medium ${i === 0 ? 'bg-surface' : 'text-muted'}`}>{t}</span>
        ))}
      </div>
    )
  }
  if (archetype === 'dialog') {
    return (
      <div className="flex h-full w-full flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-lg">
        <p className="flex shrink-0 items-center gap-2 px-4 pt-3 font-semibold"><span className="min-w-0 flex-1 truncate">{label}</span><X size={16} className="shrink-0 text-muted" aria-hidden /></p>
        <p className="min-h-0 flex-1 overflow-hidden px-4 py-2 text-[13px] text-muted">{long ? `${LONG}. ${LONG}.` : 'Supporting details for this step.'}</p>
        {height >= 110 && (
          <p className="flex shrink-0 justify-end gap-2 px-4 pb-3 text-[13px] font-medium">
            <span className="rounded-md border border-line px-3 py-1">Close</span>
            <span className="rounded-md bg-ink px-3 py-1 text-white">Continue</span>
          </p>
        )}
      </div>
    )
  }
  const heading = height >= 30 && height < 60
  return (
    <div className="flex h-full w-full items-center overflow-hidden">
      <p className={`w-full ${heading ? 'truncate text-xl font-semibold' : height < 60 ? 'truncate' : 'line-clamp-[8] break-words'}`}>{long ? `${label} ${LONG}` : label}</p>
    </div>
  )
}
