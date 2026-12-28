import { expect, test as base, type Locator, type Page } from '@playwright/test'
import { defaultStandard } from '../src/core/standard'
import { defaultCatalog } from '../src/model/catalog'

const test = base.extend<{ pageErrors: void }>({
  pageErrors: [async ({ page }, use) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
    page.on('dialog', (d) => void d.accept())
    await use()
    expect(errors).toEqual([])
  }, { auto: true }],
})

const canvas = (page: Page) => page.getByTestId('canvas')
const node = (page: Page, name: string) => page.getByTestId(`screen-node-${name}`)
const count = (page: Page) => page.getByTestId('state-count')
const element = (page: Page, name: string) => canvas(page).locator(`[data-element-id][aria-label^="${name}"]`)
const viewport = (page: Page) => page.locator('.react-flow__viewport')
type XY = [number, number]

async function boxOf(locator: Locator) {
  await expect(locator).toBeVisible()
  return (await locator.boundingBox())!
}

/** Screen point of a logical canvas coordinate. */
async function at(page: Page, x: number, y: number): Promise<XY> {
  const box = await boxOf(canvas(page))
  return [box.x + (x * box.width) / 1280, box.y + (y * box.width) / 1280]
}

async function rectOf(page: Page, name: string) {
  const [frame, box] = [await boxOf(canvas(page)), await boxOf(element(page, name))]
  const k = frame.width / 1280
  return { x: Math.round((box.x - frame.x) / k), y: Math.round((box.y - frame.y) / k), w: Math.round(box.width / k), h: Math.round(box.height / k) }
}

async function drag(page: Page, from: XY, to: XY) {
  await page.mouse.move(...from)
  await page.mouse.down()
  await page.mouse.move(...to, { steps: 8 })
  await page.mouse.up()
}

async function open(page: Page) {
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'New', exact: true })).toBeVisible()
}

async function blankEditor(page: Page) {
  await open(page)
  await page.getByRole('button', { name: 'New', exact: true }).click()
  await page.getByRole('button', { name: 'Add your first screen' }).click()
  await page.getByRole('button', { name: 'Edit Screen 1' }).click()
  await expect(canvas(page)).toBeVisible()
}

async function place(page: Page, component: string, x: number, y: number) {
  await page.getByRole('button', { name: component, exact: true }).click()
  await page.mouse.click(...(await at(page, x, y)))
}

/** Opens a project of empty screens; the first one holds a table. */
async function openScreens(page: Page, count: number) {
  await open(page)
  const screens = Array.from({ length: count }, (_, i) => ({
    id: `s${i + 1}`, name: `Screen ${i + 1}`, purpose: '', position: { x: (i % 4) * 560, y: Math.floor(i / 4) * 700 },
    size: { width: 1280, height: 800 }, decisions: {},
    elements: i ? [] : [{ kind: 'component', id: 'table', componentId: 'data-table', label: 'Orders', intent: 'new', note: '', rect: { x: 40, y: 80, width: 760, height: 320 } }],
  }))
  const project = { schemaVersion: 1, id: `fixture-${count}`, name: 'Fixture', goal: '', outOfScope: [], catalog: defaultCatalog, standard: defaultStandard, screens, links: [], startScreenId: 's1' }
  await page.getByTestId('open-project').setInputFiles({ name: 'fixture.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(project)) })
  await expect(page.locator('.react-flow__node')).toHaveCount(count)
  await expect(node(page, `Screen ${count}`)).toBeInViewport()
}

test('placing components raises states; only the drawn path starts decided', async ({ page }) => {
  await blankEditor(page)
  await page.getByRole('button', { name: 'DataTable', exact: true }).click()
  await drag(page, await at(page, 40, 120), await at(page, 840, 440))
  await expect(count(page)).toHaveText('8 of 9 states undecided')
  await place(page, 'SearchInput', 40, 40)
  await place(page, 'DangerButton', 900, 40)
  await expect(count(page)).toHaveText('14 of 15 states undecided')
  expect(await rectOf(page, 'DataTable')).toEqual({ x: 40, y: 120, w: 800, h: 320 })
  await expect(page.locator('[data-testid^="state-"][data-status]').last()).toHaveAttribute('data-testid', 'state-filled')
  await expect(page.getByRole('button', { name: 'Reopen Filled' })).toHaveCount(0)
})

test('note and pen', async ({ page }) => {
  await blankEditor(page)
  await page.keyboard.press('n')
  await drag(page, await at(page, 900, 200), await at(page, 1180, 320))
  await canvas(page).getByRole('textbox', { name: 'Note text' }).fill('Ask finance')
  await page.mouse.click(...(await at(page, 600, 700)))
  await expect(element(page, 'Note: Ask finance')).toBeVisible()
  await page.keyboard.press('p')
  await page.mouse.move(...(await at(page, 200, 560)))
  await page.mouse.down()
  for (let i = 1; i <= 10; i++) await page.mouse.move(...(await at(page, 200 + i * 30, 560 + (i % 2) * 40)))
  await page.mouse.up()
  await expect(element(page, 'Pen stroke')).toBeVisible()
})

test('move, resize, nudge, duplicate, delete and undo', async ({ page }) => {
  await blankEditor(page)
  await place(page, 'SearchInput', 40, 40)
  await drag(page, await at(page, 100, 56), await at(page, 196, 72))
  expect(await rectOf(page, 'SearchInput')).toEqual({ x: 136, y: 56, w: 280, h: 44 })
  await drag(page, await at(page, 416, 100), await at(page, 496, 124))
  expect(await rectOf(page, 'SearchInput')).toEqual({ x: 136, y: 56, w: 360, h: 72 })
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Shift+ArrowDown')
  await expect.poll(() => rectOf(page, 'SearchInput')).toEqual({ x: 137, y: 64, w: 360, h: 72 })
  await page.keyboard.press('ControlOrMeta+d')
  await expect(element(page, 'SearchInput')).toHaveCount(2)
  await page.keyboard.press('Delete')
  await expect(element(page, 'SearchInput')).toHaveCount(1)
  // delete, duplicate, two nudges
  for (let i = 0; i < 4; i++) await page.getByRole('banner').getByRole('button', { name: 'Undo', exact: true }).click()
  await expect.poll(() => rectOf(page, 'SearchInput')).toEqual({ x: 136, y: 56, w: 360, h: 72 })
})

test('states are decided three ways, or all at once', async ({ page }) => {
  await blankEditor(page)
  await place(page, 'DataTable', 40, 120)
  await page.getByRole('button', { name: 'Use standard for Loading' }).click()
  await page.getByRole('button', { name: 'Write our own for Empty' }).click()
  await page.getByRole('textbox', { name: 'What happens instead' }).fill('Show the onboarding card')
  await page.getByTestId('state-empty').getByRole('button', { name: 'Save', exact: true }).click()
  await page.getByRole('button', { name: 'Slow is not needed' }).click()
  await expect(page.getByTestId('state-slow').getByRole('button', { name: 'Save', exact: true })).toBeDisabled()
  await page.getByRole('textbox', { name: 'Why it is not needed (required)' }).fill('Cached locally')
  await page.getByTestId('state-slow').getByRole('button', { name: 'Save', exact: true }).click()
  await expect(count(page)).toHaveText('5 of 9 states undecided')
  await page.getByTestId('state-error').getByRole('button', { pressed: false }).first().click()
  await expect(page.getByText('Previewing: Error')).toBeVisible()
  await page.getByRole('button', { name: 'Use standard for all 5 undecided' }).click()
  await expect(count(page)).toHaveText('All 9 states decided')
  await page.getByRole('button', { name: 'Reopen Error' }).click()
  await expect(count(page)).toHaveText('1 of 9 states undecided')
  await expect(page.locator('[data-testid^="state-"][data-status]').first()).toHaveAttribute('data-testid', 'state-error')
})

test('selection, timing deviation and persistence', async ({ page }) => {
  await blankEditor(page)
  await place(page, 'DangerButton', 40, 40)
  await element(page, 'DangerButton').click()
  await page.getByRole('textbox', { name: 'Label' }).fill('Delete account')
  await page.getByRole('radio', { name: 'Changes' }).check()
  await page.getByRole('checkbox', { name: 'Needs permission' }).uncheck()
  await expect(page.getByRole('button', { name: 'Reset to catalog default' })).toBeVisible()
  await page.getByRole('tab', { name: 'States' }).click()
  await page.getByText('Timing on this screen').click()
  await page.getByRole('button', { name: 'Deviate on this screen' }).click()
  await page.getByRole('textbox', { name: 'Give up after (ms)' }).last().fill('30000')
  await page.getByRole('button', { name: 'Save deviation' }).click()
  await expect(page.getByText('Say why this screen is different.')).toBeVisible()
  await page.getByRole('textbox', { name: /Why this screen is different/ }).fill('Reports are slow')
  await page.getByRole('button', { name: 'Save deviation' }).click()
  await expect(page.getByText('Why: Reports are slow')).toBeVisible()
  await expect(page.getByText('Saved in this browser')).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: 'Edit Screen 1' }).click()
  await expect(element(page, 'Delete account')).toBeVisible()
  await page.getByText('Timing on this screen').click()
  await expect(page.getByText('Why: Reports are slow')).toBeVisible()
})

test('screenshot and catalog files are checked', async ({ page }) => {
  await blankEditor(page)
  const png = await page.evaluate(() => {
    const c = document.createElement('canvas')
    c.width = 2400
    c.height = 1200
    return c.toDataURL('image/png').split(',')[1]!
  })
  const file = page.getByTestId('screenshot-file')
  await file.setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') })
  await expect(page.getByRole('button', { name: 'Replace screenshot' })).toBeVisible()
  await expect.poll(async () => { const b = await boxOf(canvas(page)); return Math.round(b.width / b.height) }).toBe(2)
  await file.setInputFiles({ name: 'x.txt', mimeType: 'text/plain', buffer: Buffer.from('hi') })
  await expect(page.getByText('x.txt is not an image.')).toBeVisible()

  const catalog = page.getByTestId('import-catalog')
  await catalog.setInputFiles({ name: 'c.json', mimeType: 'application/json', buffer: Buffer.from('{"name":"x","components":[]}') })
  await expect(page.getByText('c.json is not a usable catalog. It needs a "components" list with at least one component.')).toBeVisible()
  await catalog.setInputFiles({ name: 'mine.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ ...defaultCatalog, name: 'Mine' })) })
  await expect(page.getByText('Catalog: Mine')).toBeVisible()
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export catalog' }).click()])
  expect(download.suggestedFilename()).toBe('mine-catalog.json')
})

test('board: link by dragging, edit, move, delete, undo, start screen', async ({ page }) => {
  await openScreens(page, 2)
  await node(page, 'Screen 1').hover()
  const handle = await boxOf(page.getByTestId('source-Orders'))
  const target = await boxOf(node(page, 'Screen 2'))
  await drag(page, [handle.x + handle.width / 2, handle.y + handle.height / 2], [target.x + target.width / 2, target.y + 80])
  await expect(page.locator('.react-flow__edge')).toHaveCount(1)
  await page.getByRole('button', { name: /^Link from Screen 1 to Screen 2/ }).click()
  const condition = page.getByRole('textbox', { name: 'Link condition' })
  await condition.fill('row clicked')
  await condition.press('Enter')
  await expect(page.getByRole('button', { name: 'Link from Screen 1 to Screen 2: row clicked' })).toBeVisible()

  const before = await boxOf(node(page, 'Screen 2'))
  await drag(page, [before.x + 60, before.y + 14], [before.x + 90, before.y + 74])
  await expect.poll(async () => Math.round((await boxOf(node(page, 'Screen 2'))).y - before.y)).toBeGreaterThan(40)
  await page.keyboard.press('Delete')
  await expect(page.getByText('Deleted Screen 2.')).toBeVisible()
  await page.getByRole('status').getByRole('button', { name: 'Undo' }).click()
  await expect(page.locator('.react-flow__edge')).toHaveCount(1)

  await node(page, 'Screen 2').hover()
  await node(page, 'Screen 2').getByRole('button', { name: 'Set as start' }).click()
  await expect(node(page, 'Screen 2').getByText('Start', { exact: true })).toBeVisible()
  await node(page, 'Screen 1').getByRole('button', { name: /^Confirm|^Loading/ }).first().click()
  await expect(page.getByText('Previewing: Loading')).toBeVisible()
  await page.getByRole('button', { name: 'Back to board' }).click()
  await page.getByRole('button', { name: 'Edit Screen 1' }).click()
  // Opening a screen shows the top of the list, not the Filled card at its end.
  await expect(count(page)).toBeInViewport()
})

test('board: labels stay readable and the two directions stay apart', async ({ page }) => {
  await open(page)
  const labels = page.locator('[data-testid^="link-label-"]')
  await expect(labels).toHaveCount(5)
  for (const item of [...(await labels.all()), ...(await page.locator('.react-flow__node').all())]) await expect(item).toBeInViewport({ ratio: 0.99 })
  // The links that loop around the outer screens are part of the picture too.
  for (const path of await page.locator('.react-flow__edge-path').all()) expect((await boxOf(path)).x).toBeGreaterThanOrEqual(0)
  const nodes = await Promise.all((await page.locator('.react-flow__node').all()).map(boxOf))
  const boxes = await Promise.all((await labels.all()).map(boxOf))
  const overlaps = (a: (typeof boxes)[number], b: (typeof boxes)[number]) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height
  boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => expect(overlaps(a, b), 'two labels overlap').toBe(false)))
  // Links that go back run above the screens, so their labels are clear of every node.
  for (const name of ['from Invoice detail to Invoices', 'from Refund form to Invoice detail']) {
    for (const label of await page.getByRole('button', { name: new RegExp(`^Link ${name}`) }).all()) {
      const box = await boxOf(label)
      expect(nodes.some((n) => overlaps(box, n)), `${name} label is on a node`).toBe(false)
    }
  }
})

test('board works with the keyboard alone', async ({ page }) => {
  await openScreens(page, 2)
  const tabTo = async (target: Locator) => {
    for (let i = 0; i < 60; i++) {
      await page.keyboard.press('Tab')
      if (await target.evaluate((el) => el === document.activeElement)) return
    }
    throw new Error(`Tab never reached ${target}`)
  }
  await tabTo(page.getByRole('button', { name: 'Link from Orders' }))
  await page.keyboard.press('Enter')
  await expect(page.getByRole('group', { name: 'Link to' }).getByRole('button', { name: 'Screen 2' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('.react-flow__edge')).toHaveCount(1)
  await tabTo(page.getByRole('button', { name: /^Link from Screen 1 to Screen 2/ }))
  await page.keyboard.press('Enter')
  await expect(page.getByRole('textbox', { name: 'Link condition' })).toBeFocused()
  await page.keyboard.type('paid')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: 'Link from Screen 1 to Screen 2: paid' })).toBeVisible()
  await tabTo(page.getByRole('button', { name: 'Edit Screen 2' }))
  await page.keyboard.press('Enter')
  await expect(canvas(page)).toBeVisible()
})

test('pan and zoom survive a visit to the editor', async ({ page }) => {
  await openScreens(page, 9)
  const fitted = await viewport(page).getAttribute('style')
  await page.getByRole('button', { name: /zoom in/i }).click()
  await page.mouse.move(700, 860)
  await page.mouse.down()
  await page.mouse.move(520, 700, { steps: 6 })
  await page.mouse.up()
  await expect(viewport(page)).not.toHaveAttribute('style', fitted!)
  // Zooming is animated; wait until two reads agree.
  let last = ''
  await expect.poll(async () => { const now = (await viewport(page).getAttribute('style'))!; const same = now === last; last = now; return same }).toBe(true)
  const transform = async () => (await viewport(page).evaluate((el) => getComputedStyle(el).transform))
  const moved = await transform()
  await page.getByRole('button', { name: 'Edit Screen 6' }).click()
  await expect(canvas(page)).toBeVisible()
  await page.getByRole('button', { name: 'Back to board' }).click()
  await expect(node(page, 'Screen 6')).toBeVisible()
  await expect.poll(transform).toBe(moved)
})

const catalogFile = (name: string, value: unknown) => ({ name, mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(value)) })

test('a new element reopens written decisions, and the bulk button leaves them alone', async ({ page }) => {
  await blankEditor(page)
  await place(page, 'DataTable', 40, 40)
  await page.getByRole('button', { name: 'Write our own for Empty' }).click()
  await page.getByRole('textbox', { name: 'What happens instead' }).fill('Say "No orders yet".')
  await page.getByTestId('state-empty').getByRole('button', { name: 'Save', exact: true }).click()
  await page.getByRole('button', { name: 'Offline is not needed' }).click()
  await page.getByRole('textbox', { name: 'Why it is not needed (required)' }).fill('Desk use only')
  await page.getByTestId('state-offline').getByRole('button', { name: 'Save', exact: true }).click()
  await page.getByRole('button', { name: /^Use standard for all/ }).click()
  await place(page, 'ItemList', 40, 420)

  const empty = page.getByTestId('state-empty')
  await expect(empty).toHaveAttribute('data-status', 'missing')
  await expect(empty).toContainText('It was decided before ItemList became part of it.')
  await expect(empty).toContainText('Say "No orders yet".')
  await expect(page.getByText('2 earlier decisions need a second look.')).toBeVisible()
  await page.getByRole('button', { name: 'Write our own for Empty' }).click()
  await expect(page.getByRole('textbox', { name: 'What happens instead' })).toHaveValue('Say "No orders yet".')
  await empty.getByRole('button', { name: 'Close' }).click()
  await page.getByRole('button', { name: 'Offline is not needed' }).click()
  await expect(page.getByRole('textbox', { name: 'Why it is not needed (required)' })).toHaveValue('Desk use only')
  await page.getByTestId('state-offline').getByRole('button', { name: 'Close' }).click()

  // Only the partial state is new and unwritten.
  await page.getByRole('button', { name: 'Use standard for the 1 undecided' }).click()
  await expect(count(page)).toHaveText('2 of 10 states undecided')
  await expect(page.getByRole('button', { name: /^Use standard for (all|the)/ })).toHaveCount(0)
  await page.getByRole('button', { name: 'Still applies to Empty' }).click()
  await expect(empty).toHaveAttribute('data-status', 'custom')
  await page.getByRole('button', { name: 'Back to board' }).click()
  await expect(page.getByRole('button', { name: 'Offline, undecided' })).toBeVisible()
})

test('canvas shortcuts stay on the canvas and a deletion can be undone', async ({ page }) => {
  await blankEditor(page)
  await place(page, 'DataTable', 40, 40)
  await element(page, 'DataTable').click()
  await expect(element(page, 'DataTable')).toBeFocused()
  await page.getByRole('tab', { name: 'States' }).click()
  await page.getByRole('button', { name: 'Use standard for Loading' }).click()
  await page.getByRole('button', { name: 'Change Loading' }).focus()
  for (const key of ['Backspace', 'Delete', 'ArrowRight', 'ControlOrMeta+d']) await page.keyboard.press(key)
  await expect(element(page, 'DataTable')).toHaveCount(1)
  expect((await rectOf(page, 'DataTable')).x).toBe(40)

  await element(page, 'DataTable').click()
  await page.keyboard.press('Backspace')
  await expect(element(page, 'DataTable')).toHaveCount(0)
  await expect(canvas(page)).toBeFocused()
  await expect(page.getByText('Deleted DataTable.')).toBeVisible()
  await page.getByRole('status').getByRole('button', { name: 'Undo' }).click()
  await expect(element(page, 'DataTable')).toHaveCount(1)
})

test('a half-written decision survives Escape, another state and leaving', async ({ page }) => {
  await blankEditor(page)
  await place(page, 'DataTable', 40, 40)
  const text = page.getByTestId('state-empty').getByRole('textbox')
  await page.getByRole('button', { name: 'Write our own for Empty' }).click()
  await text.fill('Half a thought')
  await text.press('Escape')
  await expect(page.getByRole('button', { name: 'Write our own for Empty' })).toBeFocused()
  await expect(page.getByTestId('state-empty')).toContainText('Unsaved draft')
  await page.getByTestId('state-error').locator('[data-title]').click()
  await page.getByRole('button', { name: 'Back to board' }).click()
  await page.getByRole('button', { name: 'Edit Screen 1' }).click()
  await page.getByRole('button', { name: 'Write our own for Empty' }).click()
  await expect(text).toHaveValue('Half a thought')
  await page.getByRole('button', { name: 'Discard draft' }).click()
  await expect(page.getByTestId('state-empty')).not.toContainText('Unsaved draft')
})

test('a catalog import says what it did to the scope', async ({ page }) => {
  await blankEditor(page)
  await place(page, 'DataTable', 40, 40)
  const input = page.getByTestId('import-catalog')
  const without = defaultCatalog.components.map(({ traits: _, ...rest }) => rest)
  await input.setInputFiles(catalogFile('old.json', { name: 'Old', components: without }))
  await expect(page.getByRole('alert')).toContainText('Component "DataTable" needs a "traits" list.')
  await expect(page.getByRole('alert')).toContainText('Use [] if nothing applies')

  await input.setInputFiles(catalogFile('plain.json', { name: 'Plain', components: defaultCatalog.components.map((c) => ({ ...c, traits: [] })) }))
  await expect(page.getByText('Catalog imported. 9 states before, 1 now.')).toBeVisible()
  await page.getByRole('button', { name: 'Undo import' }).click()
  await expect(count(page)).toHaveText('8 of 9 states undecided')
})

test('keyboard focus never falls to the page', async ({ page }) => {
  await blankEditor(page)
  await expect(page.getByRole('button', { name: 'Back to board' })).toBeFocused()
  await page.getByRole('button', { name: 'DataTable', exact: true }).press('Enter')
  await expect(element(page, 'DataTable')).toBeFocused()
  const title = (kind: string) => page.getByTestId(`state-${kind}`).locator('[data-title]')

  await page.getByRole('button', { name: 'Use standard for Loading' }).press('Enter')
  await expect(title('slow')).toBeFocused()
  await page.getByRole('button', { name: 'Slow is not needed' }).press('Enter')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Slow is not needed' })).toBeFocused()
  await page.getByRole('button', { name: 'Reopen Loading' }).press('Enter')
  await expect(title('loading')).toBeFocused()
  await page.getByRole('button', { name: /^Use standard for all/ }).press('Enter')
  await expect(count(page)).toBeFocused()
  await page.getByRole('button', { name: 'Back to board' }).press('Enter')
  await expect(page.getByRole('button', { name: 'Edit Screen 1' })).toBeFocused()
})

test('timing contradictions show while typing; small input traps', async ({ page }) => {
  await blankEditor(page)
  await page.getByText('Timing on this screen').click()
  await page.getByRole('textbox', { name: 'Slow message after (ms)' }).fill('60000')
  await expect(page.getByText(/The slow message \(60 s\) can never appear/)).toBeVisible()
  await page.getByRole('textbox', { name: 'Slow message after (ms)' }).fill('3000')
  await page.getByRole('button', { name: 'Deviate on this screen' }).click()
  await page.getByRole('textbox', { name: /Loading UI after/ }).last().fill('5000')
  await expect(page.getByText(/The loading UI \(5 s\) can never appear/)).toBeVisible()
  await page.getByRole('button', { name: 'Cancel', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Deviate on this screen' })).toBeFocused()

  const name = page.getByRole('textbox', { name: 'Screen name' })
  const undo = page.getByRole('banner').getByRole('button', { name: 'Undo', exact: true })
  await page.getByRole('button', { name: 'Back to board' }).click()
  await page.getByRole('button', { name: 'Edit Screen 1' }).click()
  await name.fill('')
  await name.press('Enter')
  await expect(name).toHaveValue('Screen 1')
  // One step only: adding the screen.
  await undo.click()
  await expect(page.getByRole('button', { name: 'Add your first screen' })).toBeVisible()
  // Redo brings the screen back, and the editor with it.
  await page.getByRole('banner').getByRole('button', { name: 'Redo' }).click()
  await expect(canvas(page)).toBeVisible()

  const tall = await page.evaluate(() => {
    const c = document.createElement('canvas')
    c.width = 100
    c.height = 1300
    return c.toDataURL('image/png').split(',')[1]!
  })
  await page.getByTestId('screenshot-file').setInputFiles({ name: 'long.png', mimeType: 'image/png', buffer: Buffer.from(tall, 'base64') })
  await expect(page.getByRole('alert')).toContainText('long.png is too tall (100 × 1300). Crop it')
})

test('a tall phone screenshot scrolls, stays phone sized and links from below the cut', async ({ page }) => {
  await openScreens(page, 2)
  await page.getByRole('button', { name: 'Edit Screen 2' }).click()
  const png = await page.evaluate(() => {
    const c = document.createElement('canvas')
    c.width = 390
    c.height = 2400
    return c.toDataURL('image/png').split(',')[1]!
  })
  await page.getByTestId('screenshot-file').setInputFiles({ name: 'phone.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') })
  await expect(page.getByRole('button', { name: 'Replace screenshot' })).toBeVisible()
  await expect.poll(async () => Math.round((await boxOf(canvas(page))).width)).toBeLessThanOrEqual(420)

  const scroller = page.getByTestId('canvas-scroll')
  await scroller.evaluate((el) => { el.scrollTop = el.scrollHeight })
  expect(await scroller.evaluate((el) => el.scrollTop)).toBeGreaterThan(1000)
  /** Screen point of a logical coordinate on the 390 wide screen, wherever it is scrolled to. */
  const point = async (x: number, y: number): Promise<XY> => {
    const b = await boxOf(canvas(page))
    return [b.x + (x * b.width) / 390, b.y + (y * b.width) / 390]
  }
  const rect = async () => {
    const [frame, b] = [await boxOf(canvas(page)), await boxOf(element(page, 'Button'))]
    const k = frame.width / 390
    return { x: Math.round((b.x - frame.x) / k), y: Math.round((b.y - frame.y) / k), w: Math.round(b.width / k), h: Math.round(b.height / k) }
  }
  await page.getByRole('button', { name: 'Button', exact: true }).click()
  await drag(page, await point(40, 2200), await point(200, 2264))
  await expect.poll(rect).toEqual({ x: 40, y: 2200, w: 160, h: 64 })
  await drag(page, await point(100, 2230), await point(132, 2198))
  await expect.poll(rect).toEqual({ x: 72, y: 2168, w: 160, h: 64 })
  await element(page, 'Button').click()
  await page.keyboard.press('Shift+ArrowDown')
  await expect.poll(rect).toEqual({ x: 72, y: 2176, w: 160, h: 64 })

  await expect(page.getByText('Saved in this browser')).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: 'Edit Screen 2' }).click()
  await scroller.evaluate((el) => { el.scrollTop = el.scrollHeight })
  await expect.poll(rect).toEqual({ x: 72, y: 2176, w: 160, h: 64 })
  await page.getByRole('button', { name: 'Back to board' }).click()

  await expect(node(page, 'Screen 2').getByText('Cut off here.')).toBeVisible()
  await node(page, 'Screen 2').hover()
  const handle = await boxOf(page.getByTestId('source-Button'))
  const target = await boxOf(node(page, 'Screen 1'))
  await drag(page, [handle.x + handle.width / 2, handle.y + handle.height / 2], [target.x + target.width / 2, target.y + 60])
  await expect(page.getByRole('button', { name: /^Link from Screen 2 to Screen 1/ })).toBeVisible()
})

test('team questions are open items, added from the states panel', async ({ page }) => {
  await blankEditor(page)
  await place(page, 'DataTable', 40, 40)
  await page.getByRole('button', { name: /^Use standard for all/ }).click()
  const block = page.getByRole('region', { name: 'Questions only your team can answer' })
  const input = block.getByRole('textbox', { name: 'Add a question' })
  await input.fill('What if the link has expired.')
  await input.press('Enter')
  await input.fill('Who may resend?')
  await input.press('Enter')
  await expect(count(page)).toHaveText('All 9 states decided, 2 open questions')
  await expect(element(page, 'Note: ')).toHaveCount(2)
  const [a, b] = [await boxOf(element(page, 'Note: What')), await boxOf(element(page, 'Note: Who'))]
  expect(a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height, 'notes overlap').toBe(false)
  await block.getByRole('button', { name: 'What if the link has expired?' }).click()
  await expect(element(page, 'Note: What')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('textbox', { name: 'Note text' })).toHaveValue('What if the link has expired?')
  await page.getByRole('button', { name: 'Back to board' }).click()
  await expect(node(page, 'Screen 1')).toContainText('Decided, 2 open questions')
})

test('a state with several causes starts with one line per part', async ({ page }) => {
  await blankEditor(page)
  await place(page, 'DataTable', 40, 40)
  await place(page, 'ItemList', 40, 420)
  const card = page.getByTestId('state-empty')
  const text = card.getByRole('textbox')
  await page.getByRole('button', { name: 'Write our own for Empty' }).click()
  await expect(text).toHaveValue('DataTable: \nItemList: ')
  await expect(card).toContainText('Write one rule per part if they differ')
  await expect(card.getByRole('button', { name: 'Save', exact: true })).toBeDisabled()
  await expect(card).not.toContainText('Unsaved draft')
  // The caret waits after the first label.
  await page.keyboard.type('No orders yet')
  await card.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(card).toContainText('DataTable: No orders yet')
  await expect(card).not.toContainText('ItemList:')
})

test('set as start can be seen before it is clicked, and linking is explained', async ({ page }) => {
  await openScreens(page, 2)
  await page.mouse.move(5, 890)
  const start = node(page, 'Screen 2').getByRole('button', { name: 'Set as start' })
  await expect(start).toHaveCSS('opacity', '1')
  await expect(page.getByTestId('source-Orders')).toHaveCSS('opacity', '1')
  await expect(page.getByText("Drag from a component's dot to another screen")).toBeVisible()
  await start.click()
  await expect(node(page, 'Screen 2').getByText('Start', { exact: true })).toBeVisible()
})
