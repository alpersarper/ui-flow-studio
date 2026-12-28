import type { Screen, Standard, StateDecision, StateKind } from '@/model'

export const defaultStandard: Standard = {
  loadingDelayMs: 300,
  slowAfterMs: 3000,
  slowMessage: 'This is taking longer than usual.',
  allowCancel: true,
  timeoutMs: 10000,
  autoRetries: 1,
  keepStaleOnRetry: true,
  lockWhileSubmitting: true,
  optimisticUpdates: false,
}

export const STATE_LABELS: Record<StateKind, string> = {
  filled: 'Filled', loading: 'Loading', slow: 'Slow', empty: 'Empty', 'filtered-empty': 'No matches', partial: 'Partial failure',
  'long-content': 'Long content', error: 'Error', timeout: 'Timeout', 'not-found': 'Not found', unauthorized: 'No access', offline: 'Offline',
  validation: 'Invalid input', 'unsaved-changes': 'Unsaved changes', submitting: 'Submitting', 'submit-error': 'Submit failed', 'submit-timeout': 'Outcome unknown', 'submit-success': 'Submit succeeded', confirm: 'Confirm',
}

export const effectiveStandard = (standard: Standard, screen: Screen): Standard => ({ ...standard, ...screen.deviation?.values })

export const formatMs = (ms: number) => (ms < 1000 ? `${ms} ms` : `${Number((ms / 1000).toFixed(3))} s`)

/** What the team does by default in each state. Pass the effective standard so timings match the screen. */
export function standardText(kind: StateKind, s: Standard): string {
  const retries = s.autoRetries === 0 ? 'no automatic retry' : `${s.autoRetries} automatic ${s.autoRetries === 1 ? 'retry' : 'retries'}`
  switch (kind) {
    case 'filled': return 'Show the data as drawn.'
    case 'loading': return `Show nothing for ${formatMs(s.loadingDelayMs)}, then a skeleton with the shape of the content.`
    case 'slow': return `After ${formatMs(s.slowAfterMs)}, show "${s.slowMessage}"${s.allowCancel ? ' with a Cancel action' : ''}.`
    case 'empty': return 'Say what will appear here and offer the action that creates the first item.'
    case 'filtered-empty': return 'Say nothing matches the current filters and offer "Clear filters". Keep the filters visible.'
    case 'partial': return 'Show what loaded. Put an inline error with Retry only where data is missing.'
    case 'long-content': return 'Truncate to one line with the full text on hover. Paginate long collections.'
    case 'error': return `After ${retries}, show an error with a Retry action. ${s.keepStaleOnRetry ? 'Keep earlier data visible while retrying.' : 'Clear earlier data while retrying.'}`
    case 'timeout': return `Give up on an attempt after ${formatMs(s.timeoutMs)}, with ${retries}, then show the timeout message with Retry.`
    case 'not-found': return 'Say the item no longer exists and link back to the list it came from. Do not offer Retry.'
    case 'unauthorized': return 'Hide actions the user cannot take. If the whole screen is refused, say so and name who can grant access.'
    case 'offline': return 'Show an offline banner, keep loaded data readable, and disable actions that need the server.'
    case 'validation': return 'Validate on submit, then on change. Put the message next to the field and focus the first invalid one.'
    case 'unsaved-changes': return 'Ask before leaving if anything was changed. Do not ask when nothing was.'
    case 'confirm': return 'Ask for confirmation, name the item affected, and label the button with the action.'
    case 'submitting': return s.optimisticUpdates
      ? `Apply the change immediately and roll back if it fails.${s.lockWhileSubmitting ? ' Ignore repeat clicks until it settles.' : ''}`
      : `Show progress on the button.${s.lockWhileSubmitting ? ' Lock it until the request settles.' : ' Allow repeat clicks.'}`
    case 'submit-error': return `Keep everything the user entered, say what went wrong, and let them try again.${s.optimisticUpdates ? ' Roll back the optimistic change.' : ''} Never retry a change automatically.`
    case 'submit-timeout': return `After ${formatMs(s.timeoutMs)} without an answer, say the outcome is unknown, never that it failed. Check whether the change went through before offering to send it again.`
    case 'submit-success': return 'Confirm briefly and show the updated data.'
  }
}

/** What was decided, in words. Pass the effective standard of the screen. */
export function decisionText(kind: StateKind, decision: StateDecision, s: Standard): string {
  if (decision.status === 'standard') return standardText(kind, s)
  return decision.status === 'custom' ? decision.description : decision.reason
}

/** Settings that contradict each other, so a state could never appear as described. */
export function standardProblems(s: Standard): { kind: StateKind; text: string }[] {
  const out: { kind: StateKind; text: string }[] = []
  const givesUpAt = s.timeoutMs * (1 + s.autoRetries)
  if (s.slowAfterMs >= givesUpAt) out.push({ kind: 'slow', text: `The slow message (${formatMs(s.slowAfterMs)}) can never appear: loading gives up after ${formatMs(givesUpAt)}.` })
  if (s.loadingDelayMs >= Math.min(s.slowAfterMs, givesUpAt)) out.push({ kind: 'loading', text: `The loading UI (${formatMs(s.loadingDelayMs)}) can never appear: ${s.slowAfterMs < givesUpAt ? `the slow message comes first, after ${formatMs(s.slowAfterMs)}` : `loading gives up after ${formatMs(givesUpAt)}`}.` })
  return out
}
