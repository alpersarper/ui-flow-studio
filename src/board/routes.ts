export interface Box { id: string; x: number; y: number; width: number; height: number }

export interface Route {
  /** Right edge of the source node and left edge of the target node, in board coordinates. */
  sourceRight: number
  targetLeft: number
  /** Set = the link runs above the nodes at this height, in lane `lane`. */
  top: number | null
  lane: number
  /** Vertical shift of a direct link, so parallel labels do not cover each other. */
  offset: number
}

export const LABEL_WIDTH = 180
/** Room for a label of up to three lines. */
const LANE_HEIGHT = 60

/**
 * Forward links run through the gap between two screens. Links that go backwards, or would pass under
 * another screen, run above everything they cross, each in its own lane. So the two directions never
 * share a line and no label sits under a node.
 */
export function routeLinks(boxes: Box[], links: { id: string; source: string; target: string }[]): Map<string, Route> {
  const byId = new Map(boxes.map((b) => [b.id, b]))
  const routes = new Map<string, Route>()
  const taken: { from: number; to: number; y: number }[] = []
  const direct = new Map<string, string[]>()

  for (const link of links) {
    const source = byId.get(link.source)
    const target = byId.get(link.target)
    if (!source || !target) continue
    const sourceRight = source.x + source.width
    const route: Route = { sourceRight, targetLeft: target.x, top: null, lane: 0, offset: 0 }
    routes.set(link.id, route)

    const blocked = boxes.some((b) => b !== source && b !== target && b.x < target.x && b.x + b.width > sourceRight)
    if (target.x >= sourceRight && !blocked) {
      const pair = `${link.source} ${link.target}`
      direct.set(pair, [...(direct.get(pair) ?? []), link.id])
      continue
    }
    const from = Math.min(source.x, target.x)
    const to = Math.max(sourceRight, target.x + target.width)
    const ceiling = Math.min(...boxes.filter((b) => b.x < to && b.x + b.width > from).map((b) => b.y))
    let y = ceiling - LANE_HEIGHT / 2 - 8
    while (taken.some((t) => t.from < to && t.to > from && Math.abs(t.y - y) < LANE_HEIGHT)) {
      y -= LANE_HEIGHT
      route.lane++
    }
    taken.push({ from, to, y })
    route.top = y
  }

  for (const ids of direct.values()) ids.forEach((id, i) => { routes.get(id)!.offset = (i - (ids.length - 1) / 2) * LANE_HEIGHT })
  return routes
}

/** A path through right-angle corners, rounded. */
export function roundedPath(points: [number, number][], radius = 10): string {
  let d = `M${points[0]![0]} ${points[0]![1]}`
  for (let i = 1; i < points.length - 1; i++) {
    const [px, py] = points[i - 1]!
    const [x, y] = points[i]!
    const [nx, ny] = points[i + 1]!
    const before = Math.hypot(x - px, y - py)
    const after = Math.hypot(nx - x, ny - y)
    const r = Math.min(radius, before / 2, after / 2)
    if (!r) continue
    d += ` L${x - ((x - px) / before) * r} ${y - ((y - py) / before) * r} Q${x} ${y} ${x + ((nx - x) / after) * r} ${y + ((ny - y) / after) * r}`
  }
  const last = points.at(-1)!
  return `${d} L${last[0]} ${last[1]}`
}
