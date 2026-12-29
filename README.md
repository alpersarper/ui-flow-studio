# UI Flow Studio

Make the scope of a feature visible before any code is written.

Draw the screens, connect them with arrows. The tool derives the states each
screen needs (loading, empty, error, timeout, no access, ...) and says why,
marks the ones nobody has decided in red, plays the flow with delays and
failures, and turns the result into a packet a developer or a coding agent can
implement from.

![Board: three screens of the "Refund an invoice" sample, with their states listed below each one and the undecided ones in red](docs/img/board.png)

> **Status:** MVP prototype, built in one sprint. It runs and is covered by unit
> and end-to-end tests, but the core promise is not proven: in the first trial
> the state list told an experienced frontend developer little they did not
> already know, and the value came from Play. See [docs/trial.md](docs/trial.md).

## Run it

```bash
npm install
npm run dev
```

Opens on <http://localhost:5180>. The first run loads a sample project,
"Refund an invoice". Tested on Node 22.

## Two-minute tour

1. **Board.** Three screens with their states underneath. Red with a dashed
   outline means nobody has decided what happens there.
2. **Refund form → Edit.** On the right, each state comes with its reason and
   three answers: standard, our own rule, not needed. Place a component from the
   left and the new states appear immediately.
3. **Play.** Click a table row and pick "Never answers". The timeline tells you
   when the flow enters an undecided state.
4. **Packet.** `spec.md`, `states.md`, `flow.json`, `components.md` and
   `acceptance.md`, downloaded as a zip.

## Your own components

In the editor, **Export** (bottom left) downloads the catalog template; edit it
and load it back with **Import**. States are derived from a component's
`traits` (`loads-data`, `mutates`, `destructive`, ...), not from its name. The
preview is drawn with generic components; your library's code is never loaded.

## Data

There is no server. A project lives in this browser's IndexedDB. Use
**Download** and **Open** to back it up or share it.

## Verify

```bash
npm run verify   # typecheck, unit tests, build, Playwright
```

The end-to-end tests drive an installed Google Chrome.

## How it is built

React 19, TypeScript, Vite, Tailwind 4, Zustand, React Flow and Zod.

```
src/model/     project schema
src/core/      scope analysis: pure, no React, no DOM, no store
src/store/     project and UI state; every edit is one undoable action
src/board/     the flow canvas
src/editor/    screen editor and component catalog
src/player/    Play: the flow with delays and failures
src/packet/    the exported packet
src/sample/    the "Refund an invoice" sample
e2e/           Playwright tests
```

## Documents

The documents are in Turkish.

| File | What |
| --- | --- |
| [docs/product-brief.md](docs/product-brief.md) | Audience, problem, promise |
| [docs/mvp-plan.md](docs/mvp-plan.md) | MVP scope and plan |
| [docs/decisions.md](docs/decisions.md) | Decisions taken during the sprint |
| [docs/features/mvp.md](docs/features/mvp.md) | Problem, system and verification for the MVP |
| [docs/review.md](docs/review.md) | Independent review findings |
| [docs/trial.md](docs/trial.md) | First-user trial |
| [docs/competitors.md](docs/competitors.md) | Competitor notes |
| [docs/try-it.md](docs/try-it.md) | A 15-minute trial guide |

## License

[MIT](LICENSE)
