import { z } from 'zod'

/** What a component does. State requirements are derived from these, never from its name. */
export const TRAITS = ['loads-data', 'collection', 'filterable', 'mutates', 'destructive', 'user-input', 'permissioned', 'long-content', 'record'] as const
export const traitSchema = z.enum(TRAITS)
export type Trait = z.infer<typeof traitSchema>

/** How the generic preview draws a component. */
export const ARCHETYPES = ['table', 'list', 'card', 'stat', 'chart', 'form', 'input', 'select', 'button', 'dialog', 'tabs', 'text', 'nav'] as const
export const archetypeSchema = z.enum(ARCHETYPES)
export type Archetype = z.infer<typeof archetypeSchema>

export const catalogComponentSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  archetype: archetypeSchema,
  importPath: z.string(),
  description: z.string().default(''),
  props: z.array(z.object({ name: z.string(), type: z.string(), required: z.boolean().default(false) })).default([]),
  /** Required, may be empty: a catalog that forgets it would silently hide states. */
  traits: z.array(traitSchema),
  defaultSize: z.object({ width: z.number().positive(), height: z.number().positive() }),
})
export type CatalogComponent = z.infer<typeof catalogComponentSchema>

export const catalogSchema = z.object({ name: z.string().min(1), components: z.array(catalogComponentSchema).min(1) }).superRefine((c, ctx) => {
  const ids = c.components.map((x) => x.id)
  const twice = ids.find((id, i) => ids.indexOf(id) !== i)
  if (twice) ctx.addIssue({ code: 'custom', message: `Component id "${twice}" is used twice`, path: ['components'] })
})
export type Catalog = z.infer<typeof catalogSchema>

export const STATE_KINDS = [
  'filled', 'loading', 'slow', 'empty', 'filtered-empty', 'partial', 'long-content', 'error', 'timeout', 'not-found', 'unauthorized', 'offline',
  'validation', 'unsaved-changes', 'submitting', 'submit-error', 'submit-timeout', 'submit-success', 'confirm',
] as const
export const stateKindSchema = z.enum(STATE_KINDS)
export type StateKind = z.infer<typeof stateKindSchema>

/** Elements that caused the state when it was decided. A new cause reopens the decision. */
const decidedFor = z.array(z.string()).optional()

export const stateDecisionSchema = z.discriminatedUnion('status', [
  /** Follows the team standard. The text is derived, so it changes when the standard does. */
  z.object({ status: z.literal('standard') }),
  z.object({ status: z.literal('custom'), description: z.string().trim().min(1), decidedFor }),
  z.object({ status: z.literal('skipped'), reason: z.string().trim().min(1), decidedFor }),
])
export type StateDecision = z.infer<typeof stateDecisionSchema>

export const standardSchema = z.object({
  /** Loading UI is not shown before this, to avoid a flash. */
  loadingDelayMs: z.number().min(0),
  /** After this the user sees slowMessage. */
  slowAfterMs: z.number().min(0),
  slowMessage: z.string(),
  allowCancel: z.boolean(),
  /** Each attempt is abandoned after this. */
  timeoutMs: z.number().min(1),
  /** Automatic retries of a failed load. Submits are never retried automatically. */
  autoRetries: z.number().int().min(0).max(5),
  keepStaleOnRetry: z.boolean(),
  lockWhileSubmitting: z.boolean(),
  optimisticUpdates: z.boolean(),
})
export type Standard = z.infer<typeof standardSchema>

export const rectSchema = z.object({ x: z.number(), y: z.number(), width: z.number().positive(), height: z.number().positive() })
export type Rect = z.infer<typeof rectSchema>

export const INTENTS = ['existing', 'new', 'change', 'remove'] as const
export const intentSchema = z.enum(INTENTS)
export type Intent = z.infer<typeof intentSchema>

export const componentElementSchema = z.object({
  kind: z.literal('component'),
  id: z.string(),
  componentId: z.string(),
  label: z.string(),
  rect: rectSchema,
  intent: intentSchema,
  note: z.string().default(''),
  /** Overrides the catalog traits for this one use. */
  traits: z.array(traitSchema).optional(),
})
export type ComponentElement = z.infer<typeof componentElementSchema>

export const noteElementSchema = z.object({ kind: z.literal('note'), id: z.string(), text: z.string(), rect: rectSchema })
export type NoteElement = z.infer<typeof noteElementSchema>

export const penElementSchema = z.object({ kind: z.literal('pen'), id: z.string(), points: z.array(z.tuple([z.number(), z.number()])).min(2) })
export type PenElement = z.infer<typeof penElementSchema>

export const elementSchema = z.discriminatedUnion('kind', [componentElementSchema, noteElementSchema, penElementSchema])
export type ScreenElement = z.infer<typeof elementSchema>

export const screenSchema = z.object({
  id: z.string(),
  name: z.string(),
  purpose: z.string().default(''),
  /** Position on the board. */
  position: z.object({ x: z.number(), y: z.number() }),
  /** Logical canvas size; element rects live in this space. */
  size: z.object({ width: z.number().positive(), height: z.number().positive() }),
  screenshot: z.string().startsWith('data:image/').optional(),
  elements: z.array(elementSchema),
  /** A required state with no entry here is undecided. */
  decisions: z.partialRecord(stateKindSchema, stateDecisionSchema),
  /** Deviation from the project standard. */
  deviation: z.object({ values: standardSchema.partial(), reason: z.string() }).optional(),
})
export type Screen = z.infer<typeof screenSchema>

export const linkSchema = z.object({
  id: z.string(),
  sourceScreenId: z.string(),
  /** null = the whole screen, e.g. an automatic redirect. */
  sourceElementId: z.string().nullable(),
  targetScreenId: z.string(),
  condition: z.string().default(''),
})
export type Link = z.infer<typeof linkSchema>

export const projectSchema = z.object({
  schemaVersion: z.literal(1),
  id: z.string(),
  name: z.string(),
  goal: z.string(),
  outOfScope: z.array(z.string()),
  catalog: catalogSchema,
  standard: standardSchema,
  screens: z.array(screenSchema),
  links: z.array(linkSchema),
  startScreenId: z.string().nullable(),
}).superRefine((p, ctx) => {
  const screens = new Map(p.screens.map((s) => [s.id, s]))
  const unique = (ids: string[], path: (string | number)[]) => {
    if (new Set(ids).size !== ids.length) ctx.addIssue({ code: 'custom', message: 'Two items share the same id', path })
  }
  unique(p.screens.map((s) => s.id), ['screens'])
  unique(p.links.map((l) => l.id), ['links'])
  p.screens.forEach((s, i) => unique(s.elements.map((e) => e.id), ['screens', i, 'elements']))
  const components = new Set(p.catalog.components.map((c) => c.id))
  p.screens.forEach((s, i) => s.elements.forEach((e, j) => {
    if (e.kind === 'component' && !components.has(e.componentId)) {
      ctx.addIssue({ code: 'custom', message: `Component "${e.componentId}" is not in the catalog`, path: ['screens', i, 'elements', j] })
    }
  }))
  p.links.forEach((l, i) => {
    const source = screens.get(l.sourceScreenId)
    const elementOk = l.sourceElementId === null || source?.elements.some((e) => e.id === l.sourceElementId)
    if (!source || !screens.has(l.targetScreenId) || !elementOk) ctx.addIssue({ code: 'custom', message: 'Link points to something that does not exist', path: ['links', i] })
  })
  if (p.startScreenId !== null && !screens.has(p.startScreenId)) ctx.addIssue({ code: 'custom', message: 'Start screen does not exist', path: ['startScreenId'] })
})
export type Project = z.infer<typeof projectSchema>
