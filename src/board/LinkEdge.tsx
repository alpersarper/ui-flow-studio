import { BaseEdge, EdgeLabelRenderer, type Edge, type EdgeProps } from '@xyflow/react'
import { LABEL_WIDTH, roundedPath, type Route } from './routes'

export type LinkEdgeType = Edge<{ route?: Route; condition: string; name: string; onSelect(id: string, byKeyboard: boolean): void }, 'link'>

export function LinkEdge({ id, sourceX, sourceY, targetX, targetY, data, selected, markerEnd }: EdgeProps<LinkEdgeType>) {
  const route = data?.route
  if (!data || !route) return null
  const out = Math.max(sourceX, route.sourceRight)
  let path: string
  let labelX: number
  let labelY: number
  if (route.top === null) {
    labelX = (out + targetX) / 2
    labelY = (sourceY + targetY) / 2 + route.offset
    const a = (out + labelX) / 2
    const b = (labelX + targetX) / 2
    path = `M${sourceX} ${sourceY} L${out} ${sourceY} C${a} ${sourceY} ${a} ${labelY} ${labelX} ${labelY} C${b} ${labelY} ${b} ${targetY} ${targetX} ${targetY}`
  } else {
    const exit = out + 18 + route.lane * 10
    const entry = targetX - 18 - route.lane * 10
    labelX = (exit + entry) / 2
    labelY = route.top
    path = roundedPath([[sourceX, sourceY], [exit, sourceY], [exit, route.top], [entry, route.top], [entry, targetY], [targetX, targetY]])
  }
  return (
    <>
      <BaseEdge id={id} path={path} markerEnd={markerEnd} interactionWidth={24} style={{ stroke: selected ? 'var(--color-accent)' : 'var(--color-muted)', strokeWidth: selected ? 2.5 : 1.5 }} />
      <EdgeLabelRenderer>
        <button
          type="button" data-testid={`link-label-${id}`} aria-pressed={selected}
          aria-label={`Link ${data.name}: ${data.condition || 'no condition'}`}
          onClick={(e) => data.onSelect(id, e.detail === 0)}
          className={`nodrag nopan pointer-events-auto absolute w-max rounded-md border bg-surface px-2 py-1 text-center text-xs leading-snug break-words ${selected ? 'border-accent ring-1 ring-accent' : 'border-line'} ${data.condition ? '' : 'text-muted'}`}
          style={{ transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`, maxWidth: LABEL_WIDTH, zIndex: 1000 }}
        >{data.condition || 'Add condition'}</button>
      </EdgeLabelRenderer>
    </>
  )
}
