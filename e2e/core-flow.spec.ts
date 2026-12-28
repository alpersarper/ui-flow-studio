import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import JSZip from 'jszip'

/** The whole promise of the product, starting from nothing. This is the "done" proof in docs/features/mvp.md. */

const canvasPoint = async (page: Page, x: number, y: number) => {
  const box = (await page.getByTestId('canvas').boundingBox())!
  return { x: box.x + (x * box.width) / 1280, y: box.y + (y * box.width) / 1280 }
}
async function place(page: Page, component: string, x: number, y: number) {
  await page.getByRole('button', { name: component, exact: true }).click()
  const p = await canvasPoint(page, x, y)
  await page.mouse.click(p.x, p.y)
}
async function readZip(page: Page) {
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download packet' }).click()])
  const zip = await JSZip.loadAsync(await readFile(await download.path()))
  return { name: download.suggestedFilename(), text: async (path: string) => (await zip.file(path)?.async('string')) ?? `MISSING FILE ${path}` }
}

test('draw, link, see the gaps, decide, play and export', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('dialog', (d) => d.accept())

  await page.goto('/')
  await page.getByRole('button', { name: 'New', exact: true }).click()
  await page.getByRole('textbox', { name: 'Feature name' }).fill('Archive orders')
  await page.getByRole('textbox', { name: 'Feature name' }).press('Enter')

  // Second screen first, so the first one has something to link to.
  await page.getByRole('button', { name: 'Add your first screen' }).click()
  await page.getByRole('button', { name: 'Add screen', exact: true }).click()
  await page.getByRole('button', { name: 'Edit Screen 2' }).click()
  await page.getByRole('textbox', { name: 'Screen name' }).fill('Order detail')
  await place(page, 'DetailCard', 80, 80)
  await page.getByRole('button', { name: 'Back to board' }).click()

  // Placing one component exposes the scope behind it.
  await page.getByRole('button', { name: 'Edit Screen 1' }).click()
  await page.getByRole('textbox', { name: 'Screen name' }).fill('Orders')
  await place(page, 'DataTable', 80, 160)
  await expect(page.getByTestId('state-count')).toHaveText('8 of 9 states undecided')
  await page.getByRole('tab', { name: 'Selection' }).click()
  await page.getByRole('combobox', { name: 'Link to' }).selectOption({ label: 'Order detail' })
  await page.getByRole('textbox', { name: /To Order detail/ }).fill('A row is clicked')
  await page.getByRole('textbox', { name: /To Order detail/ }).press('Enter')

  // An incomplete packet says so.
  await page.getByRole('button', { name: 'Packet', exact: true }).click()
  const before = await readZip(page)
  expect(before.name).toBe('feature-archive-orders.zip')
  const openSpec = await before.text('feature-archive-orders/spec.md')
  expect(openSpec).toContain('## Open decisions')
  expect(openSpec).toMatch(/\| Orders \| Timeout \|/)

  // Playing runs into a state nobody decided.
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await page.getByRole('radio', { name: 'Never answers' }).first().check()
  await page.getByRole('group', { name: 'Steps' }).or(page.getByLabel('Steps')).first().getByRole('button', { name: /Timeout/ }).click()
  await expect(page.getByTestId('stage')).toHaveAttribute('data-state', 'timeout')
  await expect(page.getByText('Nobody has decided what happens here: Timeout on Orders')).toBeVisible()

  // Decide in all three ways, then take the standard for the rest.
  await page.getByRole('button', { name: 'Decide now' }).click()
  await page.getByRole('button', { name: 'Write our own for Empty' }).click()
  await page.getByRole('textbox', { name: 'What happens instead' }).fill('Say "No orders yet" and link to the shop.')
  await page.getByTestId('state-empty').getByRole('button', { name: 'Save', exact: true }).click()
  await page.getByRole('button', { name: 'Offline is not needed' }).click()
  await page.getByRole('textbox', { name: 'Why it is not needed (required)' }).fill('Desk use only')
  await page.getByTestId('state-offline').getByRole('button', { name: 'Save', exact: true }).click()
  await page.getByRole('button', { name: 'Use standard for all 6 undecided' }).click()
  await expect(page.getByTestId('state-count')).toHaveText('All 9 states decided')
  await page.getByRole('button', { name: 'Back to board' }).click()
  await page.getByRole('button', { name: 'Edit Order detail' }).click()
  await page.getByRole('button', { name: /Use standard for all/ }).click()
  await expect(page.getByTestId('project-coverage')).toHaveText(/^All \d+ states decided$/)

  // Everything survives a reload.
  await expect(page.getByText('Saved in this browser')).toBeVisible()
  await page.reload()
  await expect(page.getByTestId('project-coverage')).toHaveText(/^All \d+ states decided$/)

  // The flow plays through the link.
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect(page.getByTestId('stage')).toHaveAttribute('data-state', 'filled')
  await page.getByTestId('stage').getByRole('button', { name: 'DataTable' }).click()
  await expect(page.getByRole('navigation', { name: 'Visited screens' })).toContainText('Order detail')

  // The finished packet carries the decisions and no gaps about states.
  await page.getByRole('button', { name: 'Packet', exact: true }).click()
  const after = await readZip(page)
  const states = await after.text('feature-archive-orders/states.md')
  expect(states).toContain('No orders yet')
  expect(states).not.toContain('**UNDECIDED**')
  const acceptance = await after.text('feature-archive-orders/acceptance.md')
  expect(acceptance).toContain('each of 2 attempts gets no response within 10 s')
  expect(acceptance).toContain('Offline: Desk use only')
  expect(acceptance).toContain('A row is clicked')
  const flow = JSON.parse(await after.text('feature-archive-orders/flow.json'))
  expect(flow.links).toHaveLength(1)
  expect(flow.screens.map((s: { name: string }) => s.name)).toEqual(['Orders', 'Order detail'])
  expect(errors).toEqual([])
})

test('a broken project file is refused and the current work stays', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('textbox', { name: 'Feature name' })).toHaveValue('Refund an invoice')
  await page.getByTestId('open-project').setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{"schemaVersion":1}') })
  await expect(page.getByRole('alert')).toContainText('bad.json is not a usable project')
  await expect(page.getByRole('textbox', { name: 'Feature name' })).toHaveValue('Refund an invoice')
})

test('a downloaded project opens again unchanged', async ({ page }) => {
  page.on('dialog', (d) => d.accept())
  await page.goto('/')
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download', exact: true }).click()])
  const path = await download.path()
  await page.getByRole('button', { name: 'New', exact: true }).click()
  await expect(page.getByTestId('project-coverage')).toHaveCount(0)
  await page.getByTestId('open-project').setInputFiles({ name: 'p.json', mimeType: 'application/json', buffer: await readFile(path) })
  await expect(page.getByRole('textbox', { name: 'Feature name' })).toHaveValue('Refund an invoice')
  await expect(page.getByTestId('project-coverage')).toHaveText('14 of 30 states undecided')
})

test('a second tab cannot overwrite newer work', async ({ context }) => {
  const [a, b] = [await context.newPage(), await context.newPage()]
  await a.goto('/')
  await b.goto('/')
  await expect(b.getByText('Saved in this browser')).toBeVisible()
  const nameA = a.getByRole('textbox', { name: 'Feature name' })
  await nameA.fill('Written in A')
  await nameA.press('Enter')
  await expect(b.getByRole('alert')).toContainText('changed in another tab')
  const nameB = b.getByRole('textbox', { name: 'Feature name' })
  await nameB.fill('Written in B')
  await nameB.press('Enter')
  await expect(a.getByText('Saved in this browser')).toBeVisible()
  await b.getByRole('button', { name: 'Reload' }).click()
  await expect(nameB).toHaveValue('Written in A')
})

test('opening another project can be undone', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Sample', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Undo, back to the previous project' })).toBeVisible()
  await page.getByRole('button', { name: 'New', exact: true }).click()
  await expect(page.getByTestId('project-coverage')).toHaveCount(0)
  await page.getByRole('button', { name: 'Undo, back to the previous project' }).click()
  await expect(page.getByRole('textbox', { name: 'Feature name' })).toHaveValue('Refund an invoice')
})

test('leaving right after an edit warns until it is stored', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Packet', exact: true }).click()
  await page.getByRole('textbox', { name: 'Goal' }).fill('Typed and not left yet')
  const dialog = page.waitForEvent('dialog')
  // Not page.reload(): that would wait forever for the navigation we are about to refuse.
  await page.evaluate(() => setTimeout(() => location.reload()))
  const asked = await dialog
  expect(asked.type()).toBe('beforeunload')
  await asked.dismiss()
  await expect(page.getByText('Saved in this browser')).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: 'Packet', exact: true }).click()
  await expect(page.getByRole('textbox', { name: 'Goal' })).toHaveValue('Typed and not left yet')
})

test('a half-written decision survives a reload', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Edit Refund form' }).click()
  await page.getByRole('button', { name: 'Write our own for Offline' }).click()
  await page.getByRole('textbox', { name: 'What happens instead' }).fill('Queue the refund')
  await page.reload()
  await page.getByRole('button', { name: 'Edit Refund form' }).click()
  await expect(page.getByTestId('state-offline')).toContainText('Unsaved draft')
  await page.getByRole('button', { name: 'Write our own for Offline' }).click()
  await expect(page.getByRole('textbox', { name: 'What happens instead' })).toHaveValue('Queue the refund')
})
