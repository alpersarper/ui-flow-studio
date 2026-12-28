import { expect, test, type Page } from '@playwright/test'

/** The player, on the sample project that a first visit loads. No fixed sleeps: steps, speed and auto-waiting. */

let errors: string[] = []

test.beforeEach(async ({ page }) => {
  errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  await page.goto('/')
  await view(page, 'Play')
  await expect(screenTitle(page)).toHaveText('Invoices')
})

test.afterEach(() => expect(errors).toEqual([]))

const view = (page: Page, name: 'Board' | 'Play') => page.getByRole('navigation', { name: 'Views' }).getByRole('button', { name }).click()
const stage = (page: Page) => page.getByTestId('stage')
const screenTitle = (page: Page) => page.getByRole('navigation', { name: 'Visited screens' }).getByRole('heading')
const loadPanel = (page: Page) => page.getByRole('group', { name: 'When the screen loads', exact: true })
const submitPanel = (page: Page) => page.getByRole('group', { name: 'When a change is sent', exact: true })
const step = (page: Page, name: RegExp) => page.getByRole('list', { name: 'Steps' }).getByRole('button', { name })
const undecided = (page: Page) => page.getByText(/Nobody has decided what happens here/)

async function toDetail(page: Page) {
  await stage(page).getByRole('button', { name: 'Invoice table' }).click()
  await expect(screenTitle(page)).toHaveText('Invoice detail')
}

async function toRefundForm(page: Page) {
  await toDetail(page)
  await stage(page).getByRole('button', { name: 'Refund', exact: true }).click()
  await expect(screenTitle(page)).toHaveText('Refund form')
}

async function sendRefund(page: Page) {
  await stage(page).getByRole('button', { name: 'Refund amount and reason' }).click()
  await expect(stage(page)).toHaveAttribute('data-state', 'confirm')
  await page.getByRole('button', { name: 'Confirm', exact: true }).click()
}

test('refunds an invoice from the list to the detail and back', async ({ page }) => {
  await toRefundForm(page)
  await expect(loadPanel(page)).toHaveCount(0)
  await sendRefund(page)
  await expect(stage(page)).toHaveAttribute('data-state', 'submitting')
  await expect(screenTitle(page)).toHaveText('Invoice detail')
})

test('a request that never answers times out after two attempts, and nobody decided that', async ({ page }) => {
  await toDetail(page)
  await loadPanel(page).getByRole('radio', { name: 'Never answers' }).check()
  await step(page, /20000 ms.*Timeout/).click()
  await expect(page.getByTestId('elapsed')).toHaveText('20000 ms')
  await expect(page.getByRole('region', { name: 'Timeline' })).toContainText('Gave up after 2 attempts')
  await expect(undecided(page)).toContainText('Timeout on Invoice detail')

  await page.getByRole('button', { name: 'Use standard' }).click()
  await expect(undecided(page)).toHaveCount(0)
  await expect(stage(page)).toHaveAttribute('data-undecided', 'false')
})

test('Decide now opens the editor on that screen', async ({ page }) => {
  await toDetail(page)
  await loadPanel(page).getByRole('radio', { name: 'Never answers' }).check()
  await step(page, /20000 ms.*Timeout/).click()
  await page.getByRole('button', { name: 'Decide now' }).click()
  await expect(page.getByRole('textbox', { name: 'Screen name' })).toHaveValue('Invoice detail')
})

test('a second click is ignored while the change is being sent', async ({ page }) => {
  await toRefundForm(page)
  await submitPanel(page).getByRole('button', { name: 'Slow', exact: true }).click()
  await sendRefund(page)
  await stage(page).getByRole('button', { name: 'Refund amount and reason' }).click()
  await expect(page.getByText('the second click is ignored')).toBeVisible()
  await expect(stage(page)).toHaveAttribute('data-state', 'submitting')
})

test('a slow load can be cancelled', async ({ page }) => {
  await toDetail(page)
  await loadPanel(page).getByRole('button', { name: 'Slow', exact: true }).click()
  await step(page, /3000 ms.*Slow/).click()
  await stage(page).getByRole('button', { name: 'Cancel', exact: true }).click()
  await expect(page.getByText('The request was cancelled.')).toBeVisible()
  await expect(stage(page)).toHaveAttribute('data-state', 'pending')
})

test('Retry sends the request again', async ({ page }) => {
  await toDetail(page)
  await loadPanel(page).getByRole('button', { name: 'Slow', exact: true }).click()
  await loadPanel(page).getByRole('radio', { name: 'Server error' }).check()
  await step(page, /10000 ms.*Error/).click()
  await stage(page).getByRole('button', { name: 'Retry' }).first().click()
  await expect(stage(page)).toHaveAttribute('data-state', /pending|loading/)
  await expect(page.getByTestId('elapsed')).not.toHaveText('10000 ms')
})

test('every state in the walk list renders on every screen', async ({ page }) => {
  const walk = async () => {
    const buttons = page.getByRole('region', { name: 'Walk every state' }).getByRole('button')
    await expect(buttons.first()).toBeVisible()
    for (const button of await buttons.all()) {
      await button.click()
      await expect(button).toHaveAttribute('aria-pressed', 'true')
      await expect(stage(page)).toBeVisible()
    }
    await page.getByRole('button', { name: 'Back to the run' }).click()
  }
  await walk()
  await toDetail(page)
  await walk()
  await stage(page).getByRole('button', { name: 'Refund', exact: true }).click()
  await walk()
})

test('deleting the screen being played falls back to the start screen', async ({ page }) => {
  await toDetail(page)
  await view(page, 'Board')
  await page.getByTestId('screen-node-Invoice detail').getByRole('heading').click()
  await page.getByRole('button', { name: 'Delete screen' }).click()
  await view(page, 'Play')
  await expect(screenTitle(page)).toHaveText('Invoices')
  await expect(page.getByRole('button', { name: 'Back', exact: true })).toBeDisabled()
})
