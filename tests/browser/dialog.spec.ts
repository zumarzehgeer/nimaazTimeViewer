import { test, expect } from '@playwright/test'

test('a dialog leaves the keyboard focus alone while the screen behind it redraws', async ({ page }) => {
  await page.goto('/demo')
  await page.getByRole('button', { name: 'Support this app', exact: true }).click()
  const copy = page.getByRole('button', { name: 'Copy', exact: true })
  await copy.focus()
  await page.waitForTimeout(2200) // the demo redraws every second
  await expect(copy).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
})
