import type { PenElement, Rect, ScreenElement } from '@/model'

export const GRID = 8
export type Point = [number, number]
export type Size = { width: number; height: number }

export const HANDLES = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'] as const
export type HandleId = (typeof HANDLES)[number]

export const snap = (v: number, on: boolean) => (on ? Math.round(v / GRID) * GRID : Math.round(v))

const within = (v: number, size: number, max: number) => Math.min(Math.max(v, 0), Math.max(0, max - size))
export const clampRect = (r: Rect, canvas: Size): Rect => ({ ...r, x: within(r.x, r.width, canvas.width), y: within(r.y, r.height, canvas.height) })

export function boundsOf(points: Point[]): Rect {
  const xs = points.map((p) => p[0])
  const ys = points.map((p) => p[1])
  const x = Math.min(...xs)
  const y = Math.min(...ys)
  return { x, y, width: Math.max(1, Math.max(...xs) - x), height: Math.max(1, Math.max(...ys) - y) }
}

export const rectOf = (e: ScreenElement): Rect => (e.kind === 'pen' ? boundsOf(e.points) : e.rect)

export const fromCorners = (a: Point, b: Point): Rect => ({
  x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]),
  width: Math.max(1, Math.abs(b[0] - a[0])), height: Math.max(1, Math.abs(b[1] - a[1])),
})

export function translate(e: ScreenElement, dx: number, dy: number): ScreenElement {
  if (e.kind === 'pen') return { ...e, points: e.points.map(([x, y]): Point => [x + dx, y + dy]) as PenElement['points'] }
  return { ...e, rect: { ...e.rect, x: e.rect.x + dx, y: e.rect.y + dy } }
}

export function resize(r: Rect, handle: HandleId, dx: number, dy: number, snapOn: boolean): Rect {
  let left = r.x
  let top = r.y
  let right = r.x + r.width
  let bottom = r.y + r.height
  if (handle.includes('w')) left = Math.min(snap(left + dx, snapOn), right - GRID)
  if (handle.includes('e')) right = Math.max(snap(right + dx, snapOn), left + GRID)
  if (handle.includes('n')) top = Math.min(snap(top + dy, snapOn), bottom - GRID)
  if (handle.includes('s')) bottom = Math.max(snap(bottom + dy, snapOn), top + GRID)
  return { x: left, y: top, width: right - left, height: bottom - top }
}

/** Quadratic curves through the midpoints, so a fast stroke does not look like a polygon. */
export function penPath(points: Point[]): string {
  const [first, ...rest] = points
  if (!first) return ''
  let d = `M${first[0]} ${first[1]}`
  for (let i = 0; i < rest.length - 1; i++) {
    const [x, y] = rest[i]!
    const [nx, ny] = rest[i + 1]!
    d += ` Q${x} ${y} ${(x + nx) / 2} ${(y + ny) / 2}`
  }
  const last = rest.at(-1)
  return last ? `${d} L${last[0]} ${last[1]}` : d
}
