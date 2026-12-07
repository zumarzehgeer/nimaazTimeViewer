import { test, expect } from '@playwright/test'

test('a simulated Ramadan day shows sehri, iftar, taraweeh and the iftar countdown', async ({ page }) => {
  await page.goto('/?demo=1')
  await expect(page.getByRole('region', { name: 'Ramadan times' })).toHaveCount(0)
  await page.getByLabel('Sample day').selectOption('ramadan')
  const panel = page.getByRole('region', { name: 'Ramadan times' })
  await expect(panel).toBeVisible()
  await expect(panel.getByText('☾ Ramadan · Day 27')).toBeVisible()
  // Sample Fajr 05:30 with sehri ending 10 minutes before; Maghrib 17:45; Isha iqamah 19:30 plus 15 minutes.
  await expect(panel.getByText('5:20 AM', { exact: true })).toBeVisible()
  await expect(panel.getByText('5:45 PM', { exact: true })).toBeVisible()
  await expect(panel.getByText('7:45 PM', { exact: true })).toBeVisible()
  await expect(panel.getByText(/^Iftar in 01:4\d:\d\d$/)).toBeVisible()
  await expect(page.getByText('27 Ramaḍān 1448 AH')).toBeVisible()
})
