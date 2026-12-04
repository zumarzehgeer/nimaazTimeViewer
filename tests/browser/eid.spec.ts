import { test, expect } from '@playwright/test'

test('the day before Eid shows both jamaat times with the note', async ({ page }) => {
  await page.goto('/?demo=1')
  await expect(page.getByRole('region', { name: 'Eid al-Fitr prayer' })).toHaveCount(0)
  await page.getByLabel('Sample day').selectOption('eidEve')
  const banner = page.getByRole('region', { name: 'Eid al-Fitr prayer' })
  await expect(banner).toBeVisible()
  await expect(banner.getByText('Tomorrow · Fri, 20 Nov 2026')).toBeVisible()
  await expect(banner.getByText('Jamaat 1')).toBeVisible()
  await expect(banner.getByText('7:30 AM', { exact: true })).toBeVisible()
  await expect(banner.getByText('9:00 AM', { exact: true })).toBeVisible()
  await expect(banner.getByText('Takbeer begins 15 minutes before each jamaat.')).toBeVisible()
})
