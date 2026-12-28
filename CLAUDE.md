# UI Flow Studio

Read `docs/product-brief.md` and `docs/mvp-plan.md` first. Contracts live in `src/model/schema.ts`,
`src/core/*.ts`, `src/store/project-store.ts`, `src/store/ui-store.ts`.

- `src/core` is pure: no React, no DOM, no store. UI derives scope with `analyzeScreen`, never stores it.
- Every project edit goes through a store action. One user gesture = one action = one undo step: keep drags
  and typing in local state and commit on release/blur (`src/ui/CommitField.tsx`).
- With Zustand 5, never return a new array/object from a selector; select `project` and derive in render.
- UI text is English, plain and short. Docs in `docs/` are Turkish.
- Colors come from the theme in `src/index.css` (`text-undecided`, `bg-board`, ...); utilities `btn`,
  `btn-primary`, `field`. Red (`undecided`) only ever means "nobody decided this". Do not use it for
  delete buttons or simulated errors. Never signal by color alone.
- Everything is keyboard reachable with a visible name. No native `alert`/`prompt`.
- Small files, no speculative options, comments only for the non-obvious. TypeScript strict, no `any`.
- `npm run typecheck`, `npm test`, `npm run e2e`. Dev server: http://localhost:5180 (already running).
- Look at your UI: write a throwaway Playwright script in `.scratch/` (gitignored) using
  `chromium.launch({ channel: 'chrome' })` against the dev server, screenshot, and read the image.
