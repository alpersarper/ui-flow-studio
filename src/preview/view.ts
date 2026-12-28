import type { ScreenPreviewProps } from './index'
import type { Trait } from '@/model'

/** How one component looks in one screen state. */
export type Mode =
  | 'normal' | 'pending' | 'skeleton' | 'empty' | 'no-match' | 'error' | 'timeout' | 'partial-error' | 'no-access' | 'hidden'
  | 'long' | 'validation' | 'submitting' | 'submit-error' | 'submit-success'

export interface ViewContext {
  state: ScreenPreviewProps['state']
  /** The one data component that still works in the partial state. */
  firstDataId: string | undefined
  anyPermissioned: boolean
  anyData: boolean
}

export function elementMode(id: string, traits: Trait[], { state, firstDataId, anyPermissioned, anyData }: ViewContext): Mode {
  const has = (t: Trait) => traits.includes(t)
  const data = has('loads-data')
  switch (state) {
    case 'pending': return data ? 'pending' : 'normal'
    case 'loading':
    case 'slow': return data ? 'skeleton' : 'normal'
    case 'empty': return has('collection') ? 'empty' : 'normal'
    case 'filtered-empty': return has('collection') ? 'no-match' : 'normal'
    case 'partial': return data && id !== firstDataId ? 'partial-error' : 'normal'
    case 'long-content': return has('long-content') ? 'long' : 'normal'
    case 'error':
    case 'timeout': return data ? state : 'normal'
    case 'unauthorized':
      if (anyPermissioned) return has('permissioned') ? 'hidden' : 'normal'
      return (anyData ? data : has('mutates')) ? 'no-access' : 'normal'
    case 'validation': return has('user-input') ? 'validation' : 'normal'
    case 'submitting':
    case 'submit-error':
    case 'submit-success': return has('mutates') ? state : 'normal'
    default: return 'normal'
  }
}

/** Modes in which the component is still there to be clicked. */
export const CLICKABLE: ReadonlySet<Mode> = new Set<Mode>(['normal', 'long', 'validation', 'submitting', 'submit-error', 'submit-success'])
