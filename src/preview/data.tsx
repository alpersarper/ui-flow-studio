import { FileQuestion, Inbox, Lock, SearchX, TriangleAlert, Unplug, WifiOff, type LucideIcon } from 'lucide-react'
import type { Archetype } from '@/model'
import { LONG, dataFields, seed } from './content'
import { ActionChip, Bar, Message, surface } from './pieces'
import type { Mode } from './view'

export interface DataProps {
  archetype: Archetype
  label: string
  /** The element's note, which may name columns. */
  note: string
  width: number
  height: number
  mode: Mode
  onRetry?: () => void
  onBack?: () => void
}

const rows = (height: number, header: number, row: number) => Math.max(1, Math.floor((height - header) / row))
const COLUMNS = 'grid min-w-0 items-center gap-3 px-3 [&>span]:truncate'

function Table({ label, note, width, height, mode }: DataProps) {
  const long = mode === 'long'
  const fields = dataFields(label, note).slice(0, width < 360 ? 2 : width < 560 ? 3 : 5)
  const count = long ? rows(height, 68, 26) : Math.min(8, rows(height, 68, 36))
  const template = { gridTemplateColumns: `minmax(0,2fr) repeat(${fields.length - 1}, minmax(0,1fr))` }
  const s = seed(label)
  return (
    <div className="flex h-full flex-col">
      {height >= 100 && <p className="shrink-0 truncate px-3 pt-2 font-semibold">{label}{long && <span className="font-normal text-muted"> · 1–{count} of 12,480</span>}</p>}
      <div className={`${COLUMNS} h-8 shrink-0 border-b border-line text-xs font-semibold text-muted`} style={template}>
        {fields.map((f) => <span key={f.name}>{f.name}</span>)}
      </div>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={`${COLUMNS} shrink-0 border-b border-line/60 text-[13px]`} style={{ ...template, height: long ? 26 : 36 }}>
          {fields.map((f, j) => <span key={f.name} className={j === 0 ? 'font-medium' : undefined}>{long && j === 0 && i % 2 === 0 ? LONG : f.value(s + i)}</span>)}
        </div>
      ))}
    </div>
  )
}

function List({ label, note, height, mode }: DataProps) {
  const [first, ...others] = dataFields(label, note)
  const long = mode === 'long'
  const rowH = long ? 40 : 52
  const s = seed(label)
  return (
    <div className="flex h-full flex-col">
      {height >= 100 && <p className="shrink-0 truncate border-b border-line px-3 py-2 font-semibold">{label}{long && <span className="font-normal text-muted"> · 3,214 items</span>}</p>}
      {Array.from({ length: long ? rows(height, 36, rowH) : Math.min(8, rows(height, 36, rowH)) }, (_, i) => (
        <div key={i} className="flex shrink-0 items-center gap-2.5 border-b border-line/60 px-3" style={{ height: rowH }}>
          <span className="size-7 shrink-0 rounded-full bg-sunken" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-medium">{long ? LONG : first!.value(s + i)}</span>
            {!long && <span className="block truncate text-xs text-muted">{others.slice(0, 2).map((f) => f.value(s + i)).join(' · ')}</span>}
          </span>
        </div>
      ))}
    </div>
  )
}

function Card({ label, note, width, height, mode }: DataProps) {
  const long = mode === 'long'
  const fields = dataFields(label, note).map((f) => [f.name, f.value(0)] as const)
  return (
    <div className="flex h-full flex-col gap-2 p-3">
      <p className="shrink-0 truncate text-base font-semibold">{long ? `${label}: ${LONG}` : label}</p>
      <dl className="grid min-h-0 flex-1 content-start gap-x-4 gap-y-2 overflow-hidden" style={{ gridTemplateColumns: `repeat(${width < 320 ? 1 : 2}, minmax(0,1fr))` }}>
        {fields.slice(0, rows(height, 48, 40) * (width < 320 ? 1 : 2)).map(([k, v], i) => (
          <div key={k} className="min-w-0">
            <dt className="truncate text-xs text-muted">{k}</dt>
            <dd className={`text-[13px] font-medium ${long && i % 2 === 0 ? 'line-clamp-2 break-words' : 'truncate'}`}>{long && i % 2 === 0 ? LONG : v}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

function Stat({ label, height, mode }: DataProps) {
  return (
    <div className="flex h-full flex-col justify-center overflow-hidden px-3">
      {height >= 56 && <p className="truncate text-xs text-muted">{label}</p>}
      <p className="truncate font-semibold tabular-nums" style={{ fontSize: Math.min(30, Math.max(14, height * 0.3)) }}>
        {mode === 'long' ? '1,284,930,117,402' : (1200 + (seed(label) % 7000)).toLocaleString('en-US')}
      </p>
    </div>
  )
}

function Chart({ label, height }: DataProps) {
  const s = seed(label)
  return (
    <div className="flex h-full flex-col gap-2 p-3">
      {height >= 90 && <p className="shrink-0 truncate font-semibold">{label}</p>}
      <svg className="min-h-0 w-full flex-1" viewBox="0 0 120 100" preserveAspectRatio="none" aria-hidden>
        {Array.from({ length: 12 }, (_, i) => {
          const h = 20 + ((s + i * 37) % 75)
          return <rect key={i} x={i * 10 + 2} y={100 - h} width={6} height={h} className="fill-accent/45" />
        })}
      </svg>
    </div>
  )
}

function Skeleton({ archetype, width, height }: DataProps) {
  if (archetype === 'stat') return <div className="flex h-full flex-col justify-center gap-2 px-3"><Bar w="50%" h={10} /><Bar w="70%" h={Math.min(26, height * 0.3)} /></div>
  if (archetype === 'chart') {
    return (
      <div className="flex h-full items-end gap-2 p-3">
        {Array.from({ length: Math.max(3, Math.min(12, Math.floor(width / 40))) }, (_, i) => <div key={i} className="flex-1 animate-pulse rounded bg-line" style={{ height: `${25 + ((i * 37) % 65)}%` }} />)}
      </div>
    )
  }
  if (archetype === 'card') {
    return (
      <div className="flex h-full flex-col gap-3 overflow-hidden p-3">
        <Bar w="55%" h={16} />
        {Array.from({ length: rows(height, 48, 34) }, (_, i) => <div key={i} className="flex flex-col gap-1.5"><Bar w="22%" h={8} /><Bar w={`${45 + ((i * 17) % 40)}%`} /></div>)}
      </div>
    )
  }
  const row = archetype === 'list' ? 52 : 36
  return (
    <div className="flex h-full flex-col overflow-hidden px-3">
      {Array.from({ length: Math.min(8, rows(height, 0, row)) }, (_, i) => (
        <div key={i} className="flex shrink-0 items-center gap-3" style={{ height: row }}>
          {archetype === 'list' && <Bar w={28} h={28} />}
          <Bar w={`${35 + ((i * 13) % 25)}%`} />
          {archetype === 'table' && <><Bar w="18%" /><Bar w="14%" /></>}
        </div>
      ))}
    </div>
  )
}

const BODIES = { table: Table, list: List, card: Card, stat: Stat, chart: Chart } as const
/** True when the mode replaces the component with a message. */
export const isProblem = (mode: Mode) => mode in PROBLEMS
export const isDataArchetype = (a: Archetype): a is keyof typeof BODIES => a in BODIES

const PROBLEMS: Partial<Record<Mode, { icon: LucideIcon; title: (label: string) => string; detail: string; action: string }>> = {
  empty: { icon: Inbox, title: (l) => `No ${l.toLowerCase()} yet`, detail: 'New items will appear here.', action: 'Add the first one' },
  'no-match': { icon: SearchX, title: () => 'Nothing matches', detail: 'Items exist, but the filters hide them all.', action: 'Clear filters' },
  error: { icon: TriangleAlert, title: (l) => `Could not load ${l.toLowerCase()}`, detail: 'The server returned an error.', action: 'Retry' },
  timeout: { icon: Unplug, title: () => 'The server did not answer', detail: 'We stopped waiting for a response.', action: 'Retry' },
  'partial-error': { icon: TriangleAlert, title: (l) => `${l} did not load`, detail: 'The rest of the screen is up to date.', action: 'Retry' },
  'not-found': { icon: FileQuestion, title: () => 'This item no longer exists', detail: 'It may have been deleted, or the link is wrong.', action: 'Back to the list' },
  'offline-empty': { icon: WifiOff, title: () => 'Nothing to show offline', detail: 'This has not been loaded yet.', action: 'Retry' },
  'no-access': { icon: Lock, title: () => 'You do not have access', detail: 'Ask an administrator for permission.', action: '' },
}

/** Problem states look the same whatever the component is. */
export function Problem({ mode, label, height, onRetry, onBack }: { mode: Mode; label: string; height: number; onRetry?: () => void; onBack?: () => void }) {
  const p = PROBLEMS[mode]
  if (!p) return null
  // A way back is only offered when there is a list to go back to.
  const action = p.action && height >= 56 && (mode !== 'not-found' || onBack) ? <ActionChip onClick={p.action === 'Retry' ? onRetry : p.action === 'Back to the list' ? onBack : undefined}>{p.action}</ActionChip> : undefined
  return <div className={surface}><Message icon={p.icon} title={p.title(label)} detail={p.detail} height={height} action={action} /></div>
}

export function DataBody(props: DataProps & { archetype: keyof typeof BODIES }) {
  const { mode, label, height } = props
  if (mode === 'pending') return <div className={surface} />
  if (mode === 'skeleton') return <div className={surface} role="img" aria-label={`${label} is loading`}><Skeleton {...props} /></div>
  if (PROBLEMS[mode]) return <Problem mode={mode} label={label} height={height} onRetry={props.onRetry} onBack={props.onBack} />
  const Body = BODIES[props.archetype]
  return <div className={surface}><Body {...props} /></div>
}
