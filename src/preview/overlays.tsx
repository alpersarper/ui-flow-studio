import { CircleAlert, CircleCheck, CircleHelp, Lock, WifiOff, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import type { NoteElement, PenElement, Rect } from '@/model'
import { ActionChip } from './pieces'

export const at = ({ x, y, width, height }: Rect) => ({ left: x, top: y, width, height })

export function Note({ note }: { note: NoteElement }) {
  return (
    <div className="pointer-events-none absolute z-20 overflow-hidden rounded-sm bg-[#fdeeb0] p-2.5 text-[15px] leading-snug break-words whitespace-pre-wrap text-ink shadow-md" style={at(note.rect)}>
      {note.text}
    </div>
  )
}

export function PenStrokes({ strokes, size }: { strokes: PenElement[]; size: { width: number; height: number } }) {
  if (!strokes.length) return null
  return (
    <svg className="pointer-events-none absolute top-0 left-0 z-20 overflow-visible" width={size.width} height={size.height} aria-hidden>
      {strokes.map((s) => <path key={s.id} d={`M ${s.points.map((p) => p.join(' ')).join(' L ')}`} className="fill-none stroke-ink" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />)}
    </svg>
  )
}

export function Removed({ label, rect }: { label: string; rect: Rect }) {
  return (
    <div
      className="pointer-events-none absolute flex items-center justify-center overflow-hidden rounded-md border border-dashed border-remove bg-surface/60" style={{
        ...at(rect), backgroundImage: 'repeating-linear-gradient(45deg, transparent 0 7px, color-mix(in srgb, var(--color-remove) 28%, transparent) 7px 9px)',
      }}
    >
      <span className="max-w-full truncate rounded bg-surface px-1.5 text-xs font-medium text-remove"><s>{label}</s> · remove</span>
    </div>
  )
}

export function IntentOutline({ intent, rect }: { intent: 'new' | 'change'; rect: Rect }) {
  const color = intent === 'new' ? 'var(--color-new)' : 'var(--color-change)'
  return (
    <div className="pointer-events-none absolute z-10 rounded-md" style={{ ...at(rect), outline: `2px solid ${color}`, outlineOffset: 1 }}>
      <span className="absolute -top-2 right-1 rounded px-1 text-[11px] leading-4 font-semibold text-white" style={{ background: color }}>{intent}</span>
    </div>
  )
}

export function OfflineBanner({ hasData }: { hasData: boolean }) {
  return (
    <p className="absolute inset-x-0 top-0 z-30 flex h-9 items-center justify-center gap-2 bg-ink px-3 text-[13px] font-medium text-white">
      <WifiOff size={15} className="shrink-0" aria-hidden /><span className="truncate">You are offline. {hasData ? 'You can read, but changes cannot be sent.' : 'Connect to load this screen.'}</span>
    </p>
  )
}

const TOASTS = {
  'submit-success': [CircleCheck, 'Done. Your change was saved.'],
  'submit-error': [CircleAlert, 'Your change was not saved. Nothing you entered was lost.'],
  'submit-timeout': [CircleHelp, 'We do not know whether your change went through.'],
} as const

export function Toast({ state }: { state: keyof typeof TOASTS }) {
  const [Icon, text] = TOASTS[state]
  return (
    <p className="pointer-events-none absolute bottom-5 left-1/2 z-30 flex max-w-[90%] -translate-x-1/2 items-center gap-2 rounded-lg bg-ink px-4 py-2.5 font-medium whitespace-nowrap text-white shadow-lg">
      <Icon size={17} className="shrink-0" aria-hidden />
      <span className="truncate">{text}</span>
    </p>
  )
}

/** What became of a change, said at the component that sent it. */
export function Callout({ rect, screen, icon: Icon, text, action }: { rect: Rect; screen: { width: number }; icon: LucideIcon; text: string; action?: ReactNode }) {
  const fromRight = rect.x + rect.width / 2 > screen.width / 2
  return (
    <div className="pointer-events-none absolute z-30" style={at(rect)}>
      <div
        role="alert" className={`absolute flex w-max max-w-[360px] items-center gap-2 rounded-lg bg-ink px-3 py-2 font-medium text-white shadow-lg ${fromRight ? 'right-0' : 'left-0'}`}
        style={rect.height >= 120 ? { bottom: 56 } : { top: rect.height + 8 }}
      >
        <Icon size={16} className="shrink-0" aria-hidden /><span className="min-w-0">{text}</span>
        {action && <span className="pointer-events-auto shrink-0 text-ink">{action}</span>}
      </div>
    </div>
  )
}

export const Denied = (props: { rect: Rect; screen: { width: number } }) => <Callout {...props} icon={Lock} text="You do not have permission to do this." />
export const Unknown = ({ onCheck, ...props }: { rect: Rect; screen: { width: number }; onCheck?: () => void }) =>
  <Callout {...props} icon={CircleHelp} text="We do not know whether this went through." action={<ActionChip onClick={onCheck}>Check again</ActionChip>} />

interface DialogProps { name: string; title: string; detail: string; stay: string; go: string; onStay?: () => void; onGo?: () => void }

export function Dialog({ name, title, detail, stay, go, onStay, onGo }: DialogProps) {
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-ink/45 p-4">
      <div role="group" aria-label={name} className="w-[400px] max-w-full rounded-xl bg-surface p-5 shadow-xl">
        <p className="line-clamp-2 text-base font-semibold">{title}</p>
        <p className="mt-1 text-[13px] text-muted">{detail}</p>
        <p className="mt-4 flex min-w-0 justify-end gap-2">
          <ActionChip onClick={onStay}>{stay}</ActionChip>
          <ActionChip onClick={onGo} primary>{go}</ActionChip>
        </p>
      </div>
    </div>
  )
}
