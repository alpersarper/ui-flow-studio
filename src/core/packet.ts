import type { ComponentElement, Link, Project, Screen, Standard, StateKind } from '@/model'
import { analyzeScreen, effectiveTraits, liveComponents, screenQuestions, type Requirement } from './analyze'
import { decisionText, effectiveStandard, formatMs, standardProblems, STATE_LABELS } from './standard'
import { buildTimeline, type Scenario, type TimelineStep } from './timeline'

export interface PacketFile {
  path: string
  /** Text, or base64 when `mime` is set. */
  content: string
  /** Set for images. */
  mime?: string
}

const oneLine = (text: string) => text.trim().replace(/\s*[\r\n]+\s*/g, ' ')
const orMissing = (text: string) => oneLine(text) || 'Not written.'
const cell = (text: string) => text.trim().replace(/\\/g, '\\\\').replace(/\|/g, '\\|').replace(/\r?\n/g, '<br>')
/** Inside a code span only the pipe needs escaping, and `<void>` survives rendering. */
const code = (text: string) => `\`${oneLine(text).replace(/\|/g, '\\|')}\``
const row = (cells: string[]) => `| ${cells.join(' | ')} |`
const table = (head: string[], rows: string[][]) => [row(head), row(head.map(() => '---')), ...rows.map(row)].join('\n')
const list = (items: string[], none = 'None.') => (items.length ? items.map((i) => `- ${i}`).join('\n') : none)
const doc = (parts: (string | false | undefined)[]) => `${parts.filter(Boolean).join('\n\n')}\n`

interface ScreenInfo { screen: Screen; title: string; reqs: Requirement[]; standard: Standard }

function read(project: Project) {
  const screens: ScreenInfo[] = project.screens.map((screen) => {
    const name = oneLine(screen.name) || 'Unnamed screen'
    const duplicate = project.screens.filter((s) => (oneLine(s.name) || 'Unnamed screen') === name).length > 1
    return { screen, title: duplicate ? `${name} (${screen.id})` : name, reqs: analyzeScreen(screen, project.catalog), standard: effectiveStandard(project.standard, screen) }
  })
  const byId = new Map(screens.map((s) => [s.screen.id, s]))
  const componentName = (e: ComponentElement) => project.catalog.components.find((c) => c.id === e.componentId)?.name ?? e.componentId
  const elementName = (e: ComponentElement) => `${oneLine(e.label) || componentName(e)} (${componentName(e)})`
  const links = project.links.map((link: Link) => {
    const source = byId.get(link.sourceScreenId)!
    const element = source.screen.elements.find((e) => e.id === link.sourceElementId)
    return {
      link, source, target: byId.get(link.targetScreenId)!,
      element: element?.kind === 'component' ? element : undefined,
      /** What the link starts from, in words. */
      from: element?.kind === 'component' ? elementName(element) : element ? 'an annotation' : 'the screen itself',
    }
  })
  return { screens, byId, links, componentName, elementName }
}
type Model = ReturnType<typeof read>

const missingCount = (m: Model) => m.screens.reduce((n, s) => n + s.reqs.filter((r) => r.status === 'missing').length, 0)

/** Everything a reader would otherwise have to guess. */
function gaps(project: Project, m: Model): string[] {
  const out: string[] = []
  if (!project.goal.trim()) out.push('The goal of the feature is not written.')
  if (!project.screens.length) out.push('There are no screens.')
  for (const s of m.screens) {
    if (!liveComponents(s.screen).length) out.push(`${s.title}: no components are placed, so no states could be derived.`)
    if (!s.screen.purpose.trim()) out.push(`${s.title}: the purpose is not written.`)
    if (s.reqs.some((r) => r.kind === 'loading')) out.push(...standardProblems(s.standard).map((x) => `${s.title}: ${x.text}`))
    out.push(...screenQuestions(s.screen).map((q) => `${s.title}: ${q}`))
    for (const e of liveComponents(s.screen)) {
      const button = project.catalog.components.find((c) => c.id === e.componentId)?.archetype === 'button'
      const goes = project.links.some((l) => l.sourceScreenId === s.screen.id && l.sourceElementId === e.id)
      if (button && e.intent !== 'existing' && !goes && !e.note.trim() && !effectiveTraits(e, project.catalog).includes('mutates')) out.push(`${s.title}: nothing says what ${m.elementName(e)} does.`)
      const traits = effectiveTraits(e, project.catalog)
      const hasContent = traits.includes('loads-data') || traits.includes('user-input')
      if (e.intent !== 'existing' && hasContent && !e.note.trim()) out.push(`${s.title}: nothing says what ${m.elementName(e)} contains. Which fields or columns?`)
    }
    if (s.screen.screenshot && !screenshotFile(s).length) out.push(`${s.title}: its screenshot could not be read, so it is not in this packet.`)
    if (s.screen.deviation && !s.screen.deviation.reason.trim()) out.push(`${s.title}: deviates from the timing standard without a reason.`)
  }
  for (const l of m.links) {
    const name = `Link from ${l.from} on ${l.source.title} to ${l.target.title}`
    if (l.element?.intent === 'remove') out.push(`${name}: its source is marked for removal. Where should this navigation start?`)
    // From a component the trigger is the click itself; from a whole screen nothing says when it happens.
    else if (!l.element && !l.link.condition.trim()) out.push(`${name}: nothing says when it happens.`)
  }
  return out
}

function openDecisions(project: Project, m: Model): string {
  const rows = m.screens.flatMap((s) => s.reqs.filter((r) => r.status === 'missing').map((r) => [cell(s.title), STATE_LABELS[r.kind], cell(r.reason)]))
  const other = gaps(project, m)
  if (!rows.length && !other.length) return ''
  return doc([
    '## Open decisions',
    'Nobody has decided these. Do not invent an answer: ask, and until then treat the behaviour as unspecified.',
    rows.length > 0 && table(['Screen', 'State', 'Why it exists'], rows),
    other.length > 0 && list(other.map(oneLine)),
  ]).trimEnd()
}

function specScreen(project: Project, m: Model, s: ScreenInfo): string {
  const components = s.screen.elements.filter((e) => e.kind === 'component')
  const items = (intent: ComponentElement['intent']) => components.filter((e) => e.intent === intent)
    .map((e) => `${m.elementName(e)}${e.note.trim() ? `: ${oneLine(e.note)}` : ''}`)
  const notes = s.screen.elements.flatMap((e) => (e.kind === 'note' && e.text.trim() ? [oneLine(e.text)] : []))
  const pens = s.screen.elements.filter((e) => e.kind === 'pen').length
  const section = (title: string, lines: string[]) => lines.length > 0 && `**${title}**\n\n${list(lines)}`
  return doc([
    `### ${s.title}${project.startScreenId === s.screen.id ? ' (start screen)' : ''}`,
    `Purpose: ${orMissing(s.screen.purpose)}`,
    section('New', items('new')),
    section('Changed', items('change')),
    section('Removed', items('remove')),
    section('Existing, unchanged (context)', items('existing')),
    !components.length && 'No components are placed on this screen.',
    section('Notes', notes),
    section('Navigation', m.links.filter((l) => l.source === s).map((l) => `${l.from} goes to ${l.target.title}. Condition: ${oneLine(l.link.condition) || (l.element ? 'always' : 'not written')}.`)),
    pens > 0 && `${pens} freehand ${pens === 1 ? 'mark is' : 'marks are'} drawn on the board and not included here.`,
    screenshotFile(s).length > 0 && `Screenshot of the screen today: \`${screenshotPath(s)}\`.`,
  ]).trimEnd()
}

const spec = (project: Project, m: Model) => doc([
  `# ${orMissing(project.name)}`,
  openDecisions(project, m),
  `## Goal\n\n${orMissing(project.goal)}`,
  `## Out of scope\n\n${list(project.outOfScope.map(oneLine).filter(Boolean), 'Nothing listed.')}`,
  '## Screens',
  ...m.screens.map((s) => specScreen(project, m, s)),
])

function flow(project: Project, m: Model): string {
  const ref = (s: ScreenInfo) => ({ screenId: s.screen.id, screen: s.title })
  const start = m.byId.get(project.startScreenId ?? '')
  return `${JSON.stringify({
    startScreen: start ? ref(start) : null,
    screens: m.screens.map(({ screen, title }) => ({
      id: screen.id, name: title, purpose: screen.purpose, size: screen.size,
      elements: screen.elements.flatMap((e) => (e.kind === 'component'
        ? [{ id: e.id, component: m.componentName(e), label: e.label, intent: e.intent, rect: e.rect, note: e.note, traits: effectiveTraits(e, project.catalog) }]
        : [])),
      notes: screen.elements.flatMap((e) => (e.kind === 'note' ? [{ text: e.text, rect: e.rect }] : [])),
    })),
    links: m.links.map((l) => ({
      id: l.link.id,
      from: { ...ref(l.source), elementId: l.link.sourceElementId, element: l.element ? l.from : null },
      to: ref(l.target),
      condition: l.link.condition,
    })),
  }, null, 2)}\n`
}

const SETTINGS: [keyof Standard, string][] = [
  ['loadingDelayMs', 'Delay before loading UI'], ['slowAfterMs', 'Slow message after'], ['slowMessage', 'Slow message'], ['allowCancel', 'Cancel offered when slow'],
  ['timeoutMs', 'Timeout per attempt'], ['autoRetries', 'Automatic retries of a failed load'], ['keepStaleOnRetry', 'Keep earlier data while retrying'],
  ['lockWhileSubmitting', 'Lock controls while submitting'], ['optimisticUpdates', 'Optimistic updates'],
]
const setting = (key: keyof Standard, value: Standard[keyof Standard]) =>
  typeof value === 'boolean' ? (value ? 'Yes' : 'No') : typeof value === 'string' ? cell(value) : key.endsWith('Ms') ? formatMs(value) : String(value)

function timelineTable(s: ScreenInfo, title: string, scenario: Scenario): string {
  const status = (state: TimelineStep['state']) => {
    const req = s.reqs.find((r) => r.kind === state)
    if (state === 'pending') return 'No change yet'
    return `${STATE_LABELS[state]}${req?.status === 'missing' ? ' (UNDECIDED)' : req?.status === 'skipped' ? ' (skipped, nothing new is shown)' : ''}`
  }
  const rows = buildTimeline('load', scenario, s.standard).map((t) => [formatMs(t.atMs), status(t.state), String(t.attempt), t.note])
  return `**${title}**\n\n${table(['At', 'Screen shows', 'Attempt', 'What happens'], rows)}`
}

function stateScreen(s: ScreenInfo): string {
  const { screen, reqs, standard } = s
  const matrix = reqs.map((r) => {
    const decision = r.decision
    return [
      STATE_LABELS[r.kind],
      decision ? cell(decisionText(r.kind, decision, standard)) : 'Not decided. Ask before building.',
      decision ? (decision.status === 'skipped' ? 'skipped' : decision.status) : '**UNDECIDED**',
      cell(r.reason),
    ]
  })
  const deviation = screen.deviation
  const changed = SETTINGS.flatMap(([key, label]) => {
    const value = deviation?.values[key]
    return value === undefined ? [] : [`${label}: ${setting(key, value)}`]
  })
  const loads = reqs.some((r) => r.kind === 'loading')
  // Slow but successful: between the slow threshold and the timeout.
  const slow = Math.floor((Math.min(standard.slowAfterMs, standard.timeoutMs) + standard.timeoutMs) / 2) - (standard.slowAfterMs >= standard.timeoutMs ? 1 : 0)
  return doc([
    `## ${s.title}`,
    deviation && changed.length > 0 && `Deviates from the standard. Reason: ${orMissing(deviation.reason)}\n\n${list(changed)}`,
    reqs.length ? table(['State', 'Decision', 'Source', 'Why it exists'], matrix) : 'No states were derived: no components are placed.',
    loads && timelineTable(s, `Timeline: the data arrives after ${formatMs(slow)}`, { latencyMs: slow, outcome: 'success' }),
    loads && timelineTable(s, 'Timeline: no response', { latencyMs: 0, outcome: 'no-response' }),
  ]).trimEnd()
}

const states = (project: Project, m: Model) => doc([
  '# States',
  'Source: `standard` follows the team standard, `custom` was written for this screen, `skipped` is deliberately not built, `UNDECIDED` has no answer yet.',
  `## Timing standard\n\n${table(['Setting', 'Value'], SETTINGS.map(([key, label]) => [label, setting(key, project.standard[key])]))}`,
  ...m.screens.map(stateScreen),
])

function components(project: Project, m: Model): string {
  const uses = m.screens.flatMap((s) => s.screen.elements.flatMap((e) => (e.kind === 'component' ? [{ s, e }] : [])))
  const used = project.catalog.components.filter((c) => uses.some((u) => u.e.componentId === c.id && u.e.intent !== 'remove'))
  const unused = project.catalog.components.filter((c) => !used.includes(c))
  const removed = uses.filter((u) => u.e.intent === 'remove')
  return doc([
    `# Components (catalog: ${orMissing(project.catalog.name)})`,
    'Rule: build the screens only from components in this catalog. If something cannot be built with them, ask before writing a new one.',
    ...used.map((c) => doc([
      `## ${c.name}`,
      `Import from ${code(c.importPath || 'unknown path')}.${c.description ? ` ${oneLine(c.description)}.` : ''}`,
      c.props.length ? table(['Prop', 'Type', 'Required'], c.props.map((p) => [code(p.name), code(p.type), p.required ? 'Yes' : 'No'])) : 'No props listed.',
      `Used on:\n\n${list(uses.filter((u) => u.e.componentId === c.id && u.e.intent !== 'remove').map((u) => `${u.s.title}: ${oneLine(u.e.label) || c.name} (${u.e.intent})${u.e.traits ? `. Differs from the catalog here: ${u.e.traits.join(', ') || 'no special behaviour'}` : ''}`))}`,
    ]).trimEnd()),
    removed.length > 0 && `## Marked for removal\n\n${list(removed.map((u) => `${u.s.title}: ${m.elementName(u.e)}`))}`,
    unused.length > 0 && `## Also in the catalog, not placed on any screen\n\n${unused.map((c) => c.name).join(', ')}`,
  ])
}

/** Given and When for one state. The Then is the decision itself. */
function situation(kind: StateKind, screen: string, what: string, s: Standard, custom: boolean): [given: string, when: string] {
  const attempts = 1 + s.autoRetries
  const open = `the ${screen} screen is loading its data`
  const shown = `the ${screen} screen is open`
  const acting = `the user triggers ${what} on the ${screen} screen`
  const each = attempts === 1 ? 'the single attempt' : `each of ${attempts} attempts`
  switch (kind) {
    case 'filled': return [shown, 'its content is available']
    // A custom text may carry its own timing, so the standard one must not contradict it.
    case 'loading': return [open, custom ? 'the response has not arrived yet' : `no response has arrived after ${formatMs(s.loadingDelayMs)}`]
    case 'slow': return [open, custom ? 'the response takes unusually long' : `no response has arrived after ${formatMs(s.slowAfterMs)}`]
    case 'empty': return [open, `${what} receives zero items`]
    case 'filtered-empty': return [`the ${screen} screen has items`, 'the search or filters match none of them']
    case 'partial': return [open, 'one request fails while another succeeds']
    case 'long-content': return [shown, `${what} receives very long text or very many items`]
    case 'error': return [open, `${each} fails`]
    case 'timeout': return [open, custom ? 'the response never arrives' : `${each} gets no response within ${formatMs(s.timeoutMs)}`]
    case 'not-found': return [open, `${what} no longer exists`]
    case 'unauthorized': return [`a user without permission is on the ${screen} screen`, 'the screen is shown or the server refuses the request']
    case 'offline': return [shown, 'the connection is lost']
    case 'validation': return [`the user is filling in ${what}`, 'they submit a value that is not accepted']
    case 'unsaved-changes': return [`the user has changed something in ${what}`, 'they try to leave the screen']
    case 'confirm': return [shown, `the user chooses ${what}`]
    case 'submitting': return [acting, 'the request has not finished']
    case 'submit-error': return [acting, `the server rejects it`]
    case 'submit-timeout': return [acting, custom ? 'the server never answers' : `there is no answer within ${formatMs(s.timeoutMs)}`]
    case 'submit-success': return [acting, 'the server confirms it']
  }
}

function acceptanceScreen(m: Model, s: ScreenInfo): string {
  const criteria: string[] = []
  const blocked: string[] = []
  const skipped: string[] = []
  for (const r of s.reqs) {
    const decision = r.decision
    const label = STATE_LABELS[r.kind]
    const unreachable = standardProblems(s.standard).find((x) => x.kind === r.kind)
    if (unreachable && decision?.status === 'standard') blocked.push(`BLOCKED, ${label}: ${unreachable.text}`)
    else if (!decision) blocked.push(`BLOCKED, ${label}: undecided. ${r.reason}`)
    else if (decision.status === 'skipped') skipped.push(`${label}: ${oneLine(decision.reason)}`)
    else {
      const what = [...new Set(s.screen.elements.flatMap((e) => (e.kind === 'component' && r.elementIds.includes(e.id) ? [oneLine(e.label) || m.componentName(e)] : [])))].join(', ')
      const [given, when] = situation(r.kind, s.title, what, s.standard, decision.status === 'custom')
      criteria.push(`[ ] **${label}.** Given ${given}, when ${when}, then: ${oneLine(decisionText(r.kind, decision, s.standard))}`)
    }
  }
  blocked.push(...screenQuestions(s.screen).map((q) => `BLOCKED, open question: ${q}`))
  for (const l of m.links.filter((x) => x.source === s)) {
    const condition = oneLine(l.link.condition)
    if (l.element?.intent === 'remove') blocked.push(`BLOCKED, link to ${l.target.title}: its source ${l.from} is marked for removal.`)
    else if (!condition && !l.element) blocked.push(`BLOCKED, link to ${l.target.title}: it starts from the screen and has no condition.`)
    else {
      const action = l.element ? `the user activates ${l.from}` : 'the condition is met'
      criteria.push(`[ ] **Link to ${l.target.title}.** Given the ${s.title} screen is open, when ${action}${condition ? ` (condition: ${condition})` : ''}, then the ${l.target.title} screen is shown.`)
    }
  }
  return doc([
    `## ${s.title}`,
    criteria.length ? list(criteria) : 'No criteria yet.',
    blocked.length > 0 && `### Blocked\n\n${list(blocked)}`,
    skipped.length > 0 && `### Out of scope\n\n${list(skipped)}`,
  ]).trimEnd()
}

const acceptance = (m: Model) => doc([
  '# Acceptance criteria',
  'Every checkbox must pass. Blocked items are not criteria: they need a decision first.',
  ...m.screens.map((s) => acceptanceScreen(m, s)),
])

function readme(project: Project, m: Model): string {
  const missing = missingCount(m)
  const other = gaps(project, m).length
  const shots = m.screens.flatMap(screenshotFile).length
  return doc([
    `# Build packet: ${orMissing(project.name)}`,
    'This folder is everything needed to implement the feature. Read the files in this order:',
    [
      '1. `spec.md`: goal, scope, screens and what changes on each.',
      '2. `states.md`: what each screen does in every non-happy state, with timings.',
      '3. `flow.json`: screens, element positions and links as data.',
      '4. `components.md`: the only components to use.',
      '5. `acceptance.md`: the checklist that defines done.',
      ...(shots ? ['6. `screens/`: how existing screens look today.'] : []),
    ].join('\n'),
    missing > 0
      ? `**${missing} ${missing === 1 ? 'state is' : 'states are'} undecided.** They are listed under "Open decisions" in \`spec.md\`.`
      : 'Every derived state has a decision.',
    other > 0 && `**${other} other ${other === 1 ? 'point is' : 'points are'} open**, under the same heading.`,
    [
      '## Rules',
      '',
      '- Do not invent behaviour for anything undecided or listed under "Open decisions". Ask.',
      '- Do not build what is out of scope or skipped.',
      '- Elements marked `existing` are already in the product: do not rebuild them. Their states in `states.md` still apply.',
    ].join('\n'),
  ])
}

/** How many open points besides undecided states the packet lists. */
export const packetGaps = (project: Project): number => gaps(project, read(project)).length

const IMAGE = /^data:(image\/[\w.+-]+)(?:;charset=[\w-]+)?(;base64)?,(.*)$/s
const imageType = (dataUrl: string) => IMAGE.exec(dataUrl)?.[1] ?? 'image/png'
const screenshotPath = (s: ScreenInfo) => `screens/${s.screen.id.replace(/[^\w-]/g, '_')}.${imageType(s.screen.screenshot!).replace('image/', '').replace('svg+xml', 'svg').replace('jpeg', 'jpg')}`
const toBase64 = (text: string) => btoa(Array.from(new TextEncoder().encode(text), (b) => String.fromCharCode(b)).join(''))

function screenshotFile(s: ScreenInfo): PacketFile[] {
  const [, mime, base64, data] = IMAGE.exec(s.screen.screenshot ?? '') ?? []
  if (!mime || data === undefined) return []
  try {
    return [{ path: screenshotPath(s), mime, content: base64 ? data : toBase64(decodeURIComponent(data)) }]
  } catch {
    return [] // malformed data URL; reported as an open point
  }
}

/** Pure: the same project always gives the same files. */
export function buildPacket(project: Project): PacketFile[] {
  const m = read(project)
  return [
    { path: 'README.md', content: readme(project, m) },
    { path: 'spec.md', content: spec(project, m) },
    { path: 'flow.json', content: flow(project, m) },
    { path: 'states.md', content: states(project, m) },
    { path: 'components.md', content: components(project, m) },
    { path: 'acceptance.md', content: acceptance(m) },
    ...m.screens.flatMap(screenshotFile),
  ]
}
