import { test, expect } from '@playwright/test'

test('the full screen follows the adhan, the wait for iqamah and the silence request', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-04T09:00:00') })
  await page.goto('/?demo=1')
  const alert = page.getByRole('region', { name: 'Prayer alert' })
  await expect(page.getByRole('heading', { name: 'Guest demo' })).toBeVisible()
  await expect(alert).toHaveCount(0)
  await page.getByLabel('Sample day').selectOption('adhan')
  await page.clock.runFor(10_000)
  await expect(alert.getByRole('heading', { name: 'Dhuhr' })).toBeVisible()
  await expect(alert.getByText('Adhan', { exact: true })).toBeVisible()
  await page.clock.runFor(3 * 60_000)
  await expect(alert.getByText('Dhuhr iqamah in')).toBeVisible()
  await page.clock.runFor(12 * 60_000)
  await expect(alert.getByRole('heading', { name: 'Please silence your phone' })).toBeVisible()
  await page.clock.runFor(11 * 60_000)
  await expect(alert).toHaveCount(0)
})

test('the alert can be put away', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-04T09:00:00') })
  await page.goto('/?demo=1')
  await page.getByLabel('Sample day').selectOption('adhan')
  await page.clock.runFor(10_000)
  await page.getByRole('button', { name: 'Show prayer times', exact: true }).click()
  await page.clock.runFor(5 * 60_000)
  await expect(page.getByRole('region', { name: 'Prayer alert' })).toHaveCount(0)
})
