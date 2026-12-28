import type { Catalog, Screen, StateKind } from '@/model'

export interface ScreenPreviewProps {
  screen: Screen
  catalog: Catalog
  /** 'pending' = nothing has loaded yet. */
  state: StateKind | 'pending'
  /** Shown in the slow state. */
  slowMessage?: string
  /** Rendered width in px; height follows the screen ratio. */
  width: number
  /** Draw notes, pen strokes and intent outlines. Default true. */
  showAnnotations?: boolean
  /** When set, components become clickable buttons. */
  onElementClick?: (elementId: string) => void
  onRetry?: () => void
  onCancel?: () => void
}

export function ScreenPreview({ screen, width }: ScreenPreviewProps) {
  return <div className="bg-surface" style={{ width, height: (width * screen.size.height) / screen.size.width }}>{screen.name}</div>
}
