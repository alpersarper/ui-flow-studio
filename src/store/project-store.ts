import { create } from 'zustand'
import { analyzeScreen, bindDecisions, defaultStandard } from '@/core'
import { defaultCatalog, type Catalog, type Link, type Project, type Screen, type ScreenElement, type Standard, type StateDecision, type StateKind } from '@/model'

export const newId = () => crypto.randomUUID().slice(0, 8)

/** A new feature keeps the team's catalog and standard. */
export const emptyProject = (team?: Pick<Project, 'catalog' | 'standard'>): Project => ({
  schemaVersion: 1, id: newId(), name: 'Untitled feature', goal: '', outOfScope: [],
  catalog: team?.catalog ?? defaultCatalog, standard: team?.standard ?? defaultStandard, screens: [], links: [], startScreenId: null,
})

const HISTORY_LIMIT = 100

interface ProjectStore {
  project: Project
  past: Project[]
  future: Project[]
  undo(): void
  redo(): void
  /** Replaces everything (import, sample, new). Undo brings the previous project back. */
  loadProject(project: Project): void
  /** First load: nothing to go back to. */
  startWith(project: Project): void
  updateProject(patch: Partial<Pick<Project, 'name' | 'goal' | 'outOfScope' | 'startScreenId'>>): void
  updateStandard(patch: Partial<Standard>): void
  /** Throws if a placed component is absent from the new catalog. */
  setCatalog(catalog: Catalog): void
  addScreen(patch?: Partial<Omit<Screen, 'id'>>): string
  updateScreen(id: string, patch: Partial<Omit<Screen, 'id' | 'elements' | 'decisions'>>): void
  removeScreen(id: string): void
  addElement(screenId: string, element: ScreenElement): void
  updateElement(screenId: string, elementId: string, patch: Partial<ScreenElement>): void
  /** Also removes links that start at the element. */
  removeElement(screenId: string, elementId: string): void
  addLink(link: Omit<Link, 'id' | 'condition'> & { condition?: string }): string
  updateLink(id: string, patch: Partial<Pick<Link, 'condition' | 'sourceElementId'>>): void
  removeLink(id: string): void
  /** Records which elements the decision was made for. null makes the state undecided again. */
  setDecision(screenId: string, kind: StateKind, decision: StateDecision | null): void
  /** Accepts the team standard for every undecided state, except where it would replace an earlier written decision. */
  acceptStandard(screenId: string): void
}

export const useProjectStore = create<ProjectStore>((set, get) => {
  /** Every edit goes through here, so every edit can be undone. Commit a drag once, on release. */
  const edit = (fn: (p: Project) => Project) => set(({ project, past }) => {
    const next = fn(project)
    return next === project ? {} : { project: next, past: [...past, project].slice(-HISTORY_LIMIT), future: [] }
  })
  const editScreen = (id: string, fn: (s: Screen) => Screen) => edit((p) => ({ ...p, screens: p.screens.map((s) => (s.id === id ? fn(s) : s)) }))

  return {
    project: emptyProject(),
    past: [],
    future: [],
    undo: () => set(({ project, past, future }) => {
      const previous = past.at(-1)
      return previous ? { project: previous, past: past.slice(0, -1), future: [project, ...future] } : {}
    }),
    redo: () => set(({ project, past, future }) => {
      const [next, ...rest] = future
      return next ? { project: next, past: [...past, project], future: rest } : {}
    }),
    loadProject: (project) => edit(() => bindDecisions(project)),
    startWith: (project) => set({ project: bindDecisions(project), past: [], future: [] }),
    updateProject: (patch) => edit((p) => ({ ...p, ...patch })),
    updateStandard: (patch) => edit((p) => ({ ...p, standard: { ...p.standard, ...patch } })),
    setCatalog: (catalog) => {
      const ids = new Set(catalog.components.map((c) => c.id))
      const orphans = get().project.screens.flatMap((s) => s.elements).filter((e) => e.kind === 'component' && !ids.has(e.componentId))
      if (orphans.length) throw new Error(`The new catalog lacks components already in use: ${[...new Set(orphans.map((e) => (e.kind === 'component' ? e.componentId : '')))].join(', ')}`)
      edit((p) => ({ ...p, catalog }))
    },
    addScreen: (patch) => {
      const id = newId()
      edit((p) => {
        const right = Math.max(0, ...p.screens.map((s) => s.position.x + 700))
        const screen: Screen = {
          name: `Screen ${p.screens.length + 1}`, purpose: '', position: { x: right, y: p.screens[0]?.position.y ?? 0 },
          size: { width: 1280, height: 800 }, elements: [], decisions: {}, ...patch, id,
        }
        return { ...p, screens: [...p.screens, screen], startScreenId: p.startScreenId ?? id }
      })
      return id
    },
    updateScreen: (id, patch) => editScreen(id, (s) => ({ ...s, ...patch })),
    removeScreen: (id) => edit((p) => {
      const screens = p.screens.filter((s) => s.id !== id)
      return {
        ...p, screens, links: p.links.filter((l) => l.sourceScreenId !== id && l.targetScreenId !== id),
        startScreenId: p.startScreenId === id ? (screens[0]?.id ?? null) : p.startScreenId,
      }
    }),
    addElement: (screenId, element) => editScreen(screenId, (s) => ({ ...s, elements: [...s.elements, element] })),
    updateElement: (screenId, elementId, patch) => editScreen(screenId, (s) => ({
      ...s, elements: s.elements.map((e) => (e.id === elementId ? ({ ...e, ...patch, id: e.id, kind: e.kind } as ScreenElement) : e)),
    })),
    removeElement: (screenId, elementId) => edit((p) => ({
      ...p,
      screens: p.screens.map((s) => (s.id === screenId ? { ...s, elements: s.elements.filter((e) => e.id !== elementId) } : s)),
      links: p.links.filter((l) => l.sourceScreenId !== screenId || l.sourceElementId !== elementId),
    })),
    addLink: (link) => {
      const same = get().project.links.find((l) => l.sourceScreenId === link.sourceScreenId && l.sourceElementId === link.sourceElementId && l.targetScreenId === link.targetScreenId)
      if (same) return same.id
      const id = newId()
      edit((p) => ({ ...p, links: [...p.links, { condition: '', ...link, id }] }))
      return id
    },
    updateLink: (id, patch) => edit((p) => ({ ...p, links: p.links.map((l) => (l.id === id ? { ...l, ...patch } : l)) })),
    removeLink: (id) => edit((p) => ({ ...p, links: p.links.filter((l) => l.id !== id) })),
    setDecision: (screenId, kind, decision) => editScreen(screenId, (s) => {
      const decisions = { ...s.decisions }
      const decidedFor = analyzeScreen(s, get().project.catalog).find((r) => r.kind === kind)?.elementIds
      if (decision) decisions[kind] = decision.status === 'standard' ? decision : { ...decision, decidedFor }
      else delete decisions[kind]
      return { ...s, decisions }
    }),
    acceptStandard: (screenId) => edit((p) => ({
      ...p,
      screens: p.screens.map((s) => {
        if (s.id !== screenId) return s
        const decisions = { ...s.decisions }
        for (const r of analyzeScreen(s, p.catalog)) {
          if (r.status === 'missing' && !r.previous) decisions[r.kind] = { status: 'standard' }
        }
        return { ...s, decisions }
      }),
    })),
  }
})
