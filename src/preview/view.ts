import type { ScreenPreviewProps } from './index'
import type { Trait } from '@/model'

/** How one component looks in one screen state. */
export type Mode =
  | 'normal' | 'pending' | 'skeleton' | 'empty' | 'no-match' | 'error' | 'timeout' | 'partial-error' | 'no-access' | 'hidden'
  | 'long' | 'validation' | 'not-found' | 'offline-empty' | 'edited' | 'submitting' | 'submit-error' | 'submit-timeout' | 'submit-success'

export interface ViewContext {
  state: ScreenPreviewProps['state']
  /** The one data component that still works in the partial state. */
  firstDataId: string | undefined
  anyPermissioned: boolean
  anyData: boolean
  /** A refused change: everything stays as it was, and the message goes to that component. */
  refused: boolean
  /** Data had been shown before the connection dropped. */
  hasData: boolean
}

export function elementMode(id: string, traits: Trait[], { state, firstDataId, anyPermissioned, anyData, refused, hasData }: ViewContext): Mode {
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
      if (refused) return 'normal'
      if (has('permissioned')) return 'hidden'
      if (anyData) return data ? 'no-access' : 'normal'
      return !anyPermissioned && has('mutates') ? 'no-access' : 'normal'
    case 'not-found': return has('record') ? 'not-found' : 'normal'
    case 'offline': return data && !hasData ? 'offline-empty' : 'normal'
    case 'unsaved-changes': return has('user-input') ? 'edited' : 'normal'
    case 'validation': return has('user-input') ? 'validation' : 'normal'
    case 'submitting':
    case 'submit-error':
    case 'submit-timeout':
    case 'submit-success': return has('mutates') ? state : 'normal'
    default: return 'normal'
  }
}

/** Modes in which the component is still there to be clicked. */
export const CLICKABLE: ReadonlySet<Mode> = new Set<Mode>(['normal', 'long', 'validation', 'submitting', 'submit-error', 'submit-success'])
