import type { CatalogComponent, ComponentElement, ScreenElement } from '@/model'
import { newId } from '@/store'
import { clampRect, type Point, type Size } from './geometry'

export function newComponent(component: CatalogComponent, existing: ScreenElement[], at: Point, canvas: Size, drawn?: Size): ComponentElement {
  const size = drawn ?? component.defaultSize
  const same = existing.filter((e) => e.kind === 'component' && e.componentId === component.id).length
  return {
    kind: 'component', id: newId(), componentId: component.id,
    label: same ? `${component.name} ${same + 1}` : component.name,
    rect: clampRect({ x: at[0], y: at[1], width: Math.min(size.width, canvas.width), height: Math.min(size.height, canvas.height) }, canvas),
    intent: 'new', note: '',
  }
}

export function elementName(e: ScreenElement): string {
  if (e.kind === 'component') return e.label
  if (e.kind === 'note') return `Note: ${e.text.slice(0, 30)}`
  return 'Pen stroke'
}
