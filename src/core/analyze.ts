import type { Catalog, ComponentElement, Project, Screen, StateDecision, StateKind, Trait } from '@/model'

export type RequirementStatus = 'missing' | StateDecision['status']

export interface Requirement {
  kind: StateKind
  /** Why this state exists, in words a teammate can argue with. */
  reason: string
  /** Elements that cause it. */
  elementIds: string[]
  status: RequirementStatus
  /** Read this instead of screen.decisions: it includes defaults. */
  decision?: StateDecision
  /** An earlier decision that did not consider everything that now causes this state. */
  previous?: StateDecision
}

export interface Coverage { required: number; decided: number; missing: number }

export function effectiveTraits(element: ComponentElement, catalog: Catalog): Trait[] {
  return element.traits ?? catalog.components.find((c) => c.id === element.componentId)?.traits ?? []
}

/** Components that will exist once the feature ships: everything except the ones marked for removal. */
export function liveComponents(screen: Screen): ComponentElement[] {
  return screen.elements.filter((e): e is ComponentElement => e.kind === 'component' && e.intent !== 'remove')
}

const names = (els: ComponentElement[]) => {
  const labels = [...new Set(els.map((e) => e.label))]
  return labels.length > 2 ? `${labels.slice(0, 2).join(', ')} and ${labels.length - 2} more` : labels.join(' and ')
}

/** Single entry point for scope analysis. A model-backed analyzer can replace it with the same signature. */
export function analyzeScreen(screen: Screen, catalog: Catalog): Requirement[] {
  const live = liveComponents(screen)
  const having = (...traits: Trait[]) => live.filter((e) => traits.every((t) => effectiveTraits(e, catalog).includes(t)))
  const out: Requirement[] = []
  const need = (kind: StateKind, els: ComponentElement[], reason: string) => {
    const elementIds = els.map((e) => e.id)
    // Drawing the screen is the decision for the happy path, so it never counts as a gap.
    const made = screen.decisions[kind] ?? (kind === 'filled' ? { status: 'standard' as const } : undefined)
    const added = made && made.status !== 'standard' && made.decidedFor && kind !== 'filled' ? els.filter((e) => !made.decidedFor!.includes(e.id)) : []
    out.push(added.length
      ? { kind, elementIds, status: 'missing', previous: made, reason: `${reason} It was decided before ${names(added)} became part of it.` }
      : { kind, elementIds, status: made?.status ?? 'missing', decision: made, reason })
  }

  const loads = having('loads-data')
  const collections = having('collection')
  const filters = having('filterable')
  const records = having('record')
  const long = having('long-content')
  const inputs = having('user-input')
  const mutates = having('mutates')
  const destructive = having('destructive')
  const permissioned = having('permissioned')

  if (live.length) need('filled', live, 'The happy path everyone already pictures.')
  if (loads.length) {
    need('loading', loads, `There is a wait before data arrives for ${names(loads)}.`)
    need('slow', loads, `Data for ${names(loads)} may take longer than people are willing to wait.`)
  }
  if (collections.length) need('empty', collections, `There may be zero items in ${names(collections)}.`)
  if (collections.length && filters.length) need('filtered-empty', [...collections, ...filters], `${names(filters)} can hide every item in ${names(collections)}. That is not the same as having none.`)
  if (loads.length > 1) need('partial', loads, `Data for ${names(loads)} loads separately, so one part can fail while the rest works.`)
  if (long.length) need('long-content', long, `You do not control how much text or how many items end up in ${names(long)}.`)
  if (loads.length) {
    need('error', loads, `The request behind ${names(loads)} can fail.`)
    need('timeout', loads, `The request behind ${names(loads)} may never answer.`)
  }
  const server = [...new Set([...loads, ...mutates])]
  if (records.length) need('not-found', records, `The record behind ${names(records)} may be deleted, or the link to it may be wrong.`)
  const refusable = server.filter((e) => !permissioned.includes(e))
  if (permissioned.length || server.length) {
    need('unauthorized', [...permissioned, ...refusable], [
      permissioned.length && `Not everyone may use ${names(permissioned)}.`,
      refusable.length && `The server can refuse ${names(refusable)}.`,
    ].filter(Boolean).join(' '))
  }
  if (server.length) need('offline', server, 'The connection can drop while this screen is open.')
  if (inputs.length) {
    need('validation', inputs, `People will enter something ${names(inputs)} cannot accept.`)
    need('unsaved-changes', inputs, `People will leave with ${names(inputs)} half filled in.`)
  }
  if (destructive.length) need('confirm', destructive, `There is no undo for ${names(destructive)}.`)
  if (mutates.length) {
    need('submitting', mutates, `The change behind ${names(mutates)} takes time, and people click twice.`)
    need('submit-error', mutates, `The change behind ${names(mutates)} can be rejected.`)
    need('submit-timeout', mutates, `No answer does not mean it failed: the change behind ${names(mutates)} may have gone through.`)
    need('submit-success', mutates, `People need to know ${names(mutates)} worked.`)
  }
  return out
}

export function screenCoverage(screen: Screen, catalog: Catalog): Coverage {
  const reqs = analyzeScreen(screen, catalog)
  const missing = reqs.filter((r) => r.status === 'missing').length
  return { required: reqs.length, decided: reqs.length - missing, missing }
}

export function projectCoverage(project: Project): Coverage {
  return project.screens.map((s) => screenCoverage(s, project.catalog)).reduce<Coverage>(
    (a, b) => ({ required: a.required + b.required, decided: a.decided + b.decided, missing: a.missing + b.missing }),
    { required: 0, decided: 0, missing: 0 },
  )
}

/** Written decisions from files without `decidedFor` get the elements present now, so later additions reopen them too. */
export function bindDecisions(project: Project): Project {
  const screens = project.screens.map((screen) => {
    const unbound = analyzeScreen(screen, project.catalog).filter((r) => r.decision && r.decision.status !== 'standard' && !r.decision.decidedFor)
    if (!unbound.length) return screen
    return { ...screen, decisions: { ...screen.decisions, ...Object.fromEntries(unbound.map((r) => [r.kind, { ...r.decision, decidedFor: r.elementIds }])) } }
  })
  return screens.every((s, i) => s === project.screens[i]) ? project : { ...project, screens }
}

/** Questions people wrote in notes. Only they know the domain, so this is where feature-specific gaps come from. */
export function screenQuestions(screen: Screen): string[] {
  const texts = screen.elements.flatMap((e) => (e.kind === 'note' ? [e.text] : e.kind === 'component' && e.intent !== 'remove' ? [e.note] : []))
  return texts.flatMap((t) => t.match(/[^.!?\n]*\?/g) ?? []).map((q) => q.trim()).filter((q) => q.length > 1)
}
