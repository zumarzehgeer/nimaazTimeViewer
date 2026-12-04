import { test, expect } from '@playwright/test'

test('support shows a UPI QR code with clear wording and closes with Escape', async ({ page }) => {
  await page.goto('/')
  const open = page.getByRole('button', { name: 'Support this app', exact: true })
  await open.click()
  const dialog = page.getByRole('dialog', { name: 'Support Nimaaz Time Viewer' })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('img', { name: 'UPI payment QR code' })).toBeVisible()
  await expect(dialog.getByText('example@upi', { exact: true })).toBeVisible()
  await expect(dialog.getByText(/not a donation to a mosque or charity/)).toBeVisible()
  await expect(dialog.getByText(/not tax-deductible/)).toBeVisible()
  // QR only: no payment link that a desktop browser could not open.
  await expect(dialog.locator('a[href^="upi:"]')).toHaveCount(0)
  await expect(dialog.getByRole('button', { name: 'Close', exact: true })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(open).toBeFocused()
})

test('the demo offers support in its controls, never on the display itself', async ({ page }) => {
  await page.goto('/?demo=1')
  await expect(page.getByRole('button', { name: 'Support this app', exact: true })).toHaveCount(1)
  await expect(page.locator('header.demo-controls').getByRole('button', { name: 'Support this app', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Support this app', exact: true }).click()
  await page.getByRole('button', { name: 'Close', exact: true }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
})
