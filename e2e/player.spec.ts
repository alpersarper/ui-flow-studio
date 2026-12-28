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
  await expect(page.getByRole('region', { name: 'Timeline' })).toContainText('No answer to any of 2 attempts')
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

const walkState = (page: Page, name: string) => page.getByRole('region', { name: 'Walk every state' }).getByRole('button', { name: new RegExp(`^${name} `) })
const outcome = (page: Page, name: string) => loadPanel(page).getByRole('radio', { name })

test('a refused load hides the permissioned action and the data', async ({ page }) => {
  await toDetail(page)
  await outcome(page, 'No access').check()
  await expect(stage(page)).toHaveAttribute('data-state', 'unauthorized')
  await expect(stage(page).getByText('You do not have access')).toHaveCount(2)
  await expect(stage(page).getByRole('button', { name: 'Refund', exact: true })).toHaveCount(0)
  await expect(stage(page).getByText('Status', { exact: true })).toHaveCount(0)
})

test('a refused change keeps what was entered and says so at the form', async ({ page }) => {
  await toRefundForm(page)
  await submitPanel(page).getByRole('radio', { name: 'No access' }).check()
  await sendRefund(page)
  await expect(stage(page).getByRole('alert')).toHaveText('You do not have permission to do this.')
  await expect(stage(page).getByText('Charged twice')).toBeVisible()
  await expect(stage(page).getByText('You do not have access')).toHaveCount(0)
})

test('offline keeps loaded data, and shows none that never arrived', async ({ page }) => {
  await toDetail(page)
  await expect(stage(page)).toHaveAttribute('data-state', 'filled')
  await outcome(page, 'Offline').check()
  await expect(stage(page)).toHaveAttribute('data-state', 'offline')
  await expect(stage(page).getByText('Status', { exact: true })).toBeVisible()
  // Starting over while still offline: nothing was loaded on this visit.
  await page.getByRole('button', { name: 'Restart' }).click()
  await expect(screenTitle(page)).toHaveText('Invoices')
  await expect(stage(page).getByText('Nothing to show offline')).toBeVisible()
  await expect(stage(page).getByRole('button', { name: 'Invoice table' })).toHaveCount(0)
})

test('Decide now opens the editor on the state that was playing', async ({ page }) => {
  await toDetail(page)
  await outcome(page, 'Never answers').check()
  await step(page, /20000 ms.*Timeout/).click()
  await page.getByRole('button', { name: 'Decide now' }).click()
  await expect(page.getByTestId('state-timeout').getByRole('button', { pressed: true })).toBeVisible()
})

test('a deleted item is reported without Retry and leads back', async ({ page }) => {
  await expect(outcome(page, 'Item is gone')).toBeDisabled()
  await toDetail(page)
  await outcome(page, 'Item is gone').check()
  await expect(stage(page)).toHaveAttribute('data-state', 'not-found')
  await expect(stage(page).getByText('This item no longer exists')).toBeVisible()
  await expect(stage(page).getByRole('button', { name: 'Retry' })).toHaveCount(0)
  await stage(page).getByRole('button', { name: 'Back to the list' }).click()
  await expect(screenTitle(page)).toHaveText('Invoices')
})

test('leaving a half filled form asks first', async ({ page }) => {
  await toRefundForm(page)
  await walkState(page, 'Unsaved changes').click()
  await expect(stage(page).getByRole('group', { name: 'Unsaved changes' })).toBeVisible()
  await stage(page).getByRole('button', { name: 'Stay' }).click()
  await expect(stage(page)).toHaveAttribute('data-state', 'filled')
})

test('a change that gets no answer is reported as unknown, never as failed', async ({ page }) => {
  await toRefundForm(page)
  await submitPanel(page).getByRole('radio', { name: 'Never answers' }).check()
  await sendRefund(page)
  await step(page, /10000 ms.*Outcome unknown/).click()
  await expect(stage(page).getByText('We do not know whether this went through.')).toBeVisible()
  await expect(stage(page).getByText('We do not know whether your change went through.')).toBeVisible()
  await expect(stage(page).getByText(/not sent|not saved/i)).toHaveCount(0)
  await expect(stage(page).getByText('Charged twice')).toBeVisible()
  await stage(page).getByRole('button', { name: 'Check again' }).click()
  await expect(stage(page)).toHaveAttribute('data-state', 'filled')
})

test('a written rule is shown as what counts', async ({ page }) => {
  await walkState(page, 'Empty').click()
  await expect(page.getByText('your written rule is what counts')).toBeVisible()
  await expect(page.getByText('invoices are generated by billing')).toBeVisible()
})

test('playing can start on any screen without changing the project', async ({ page }) => {
  await page.getByRole('combobox', { name: 'Start from' }).selectOption({ label: 'Refund form' })
  await expect(screenTitle(page)).toHaveText('Refund form')
  await expect(page.getByRole('button', { name: 'Back', exact: true })).toBeDisabled()
  await page.getByRole('button', { name: 'Restart' }).click()
  await expect(screenTitle(page)).toHaveText('Refund form')
  await view(page, 'Board')
  await expect(page.getByTestId('screen-node-Invoices')).toContainText('Start')
})
