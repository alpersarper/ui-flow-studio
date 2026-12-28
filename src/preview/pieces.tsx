import { LoaderCircle, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

export const surface = 'h-full w-full overflow-hidden rounded-lg border border-line bg-surface'

/** A real button inside the drawing. Sits above the component's own click target. */
export function ActionChip({ children, onClick, primary }: { children: ReactNode; onClick?: () => void; primary?: boolean }) {
  const look = `relative z-20 inline-flex h-7 max-w-full shrink-0 items-center gap-1 truncate rounded-md border px-2.5 text-[13px] font-medium ${primary ? 'border-ink bg-ink text-white' : 'border-line bg-surface'}`
  // Without a handler it is only a picture of a button.
  return onClick ? <button type="button" className={look} onClick={onClick}>{children}</button> : <span className={look}>{children}</span>
}

export const Spinner = () => <LoaderCircle size={14} className="shrink-0 animate-spin" aria-hidden />

/** Icon, sentence and action, stacked when there is room and in one row when there is not. */
export function Message({ icon: Icon, title, detail, action, height }: { icon: LucideIcon; title: string; detail?: string; action?: ReactNode; height: number }) {
  const compact = height < 130
  return (
    <div className={`flex h-full w-full items-center justify-center overflow-hidden text-center ${compact ? 'gap-2 px-2' : 'flex-col gap-2 p-4'}`}>
      {height >= 40 && <Icon size={compact ? 16 : 26} className="shrink-0 text-muted" aria-hidden />}
      <div className="min-w-0">
        <p className={`font-semibold ${compact ? 'truncate text-[13px]' : 'line-clamp-2'}`}>{title}</p>
        {detail && height >= 170 && <p className="line-clamp-2 text-[13px] text-muted">{detail}</p>}
      </div>
      {action}
    </div>
  )
}

export function Bar({ w = '100%', h = 12 }: { w?: number | string; h?: number }) {
  return <div className="shrink-0 animate-pulse rounded bg-line" style={{ width: w, height: h, maxWidth: '100%' }} />
}
