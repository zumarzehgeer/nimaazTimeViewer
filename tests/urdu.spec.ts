import { test, expect } from '@playwright/test'

test('the demo can be reviewed in right-to-left Urdu without remembering it', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/?demo=1&lang=ur')
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  await expect(page.locator('html')).toHaveAttribute('lang', 'ur')
  await expect(page.getByText('ظہر', { exact: true }).filter({ visible: true }).first()).toBeVisible()
  await expect(page.getByText('اگلی نماز', { exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  expect(await page.evaluate(() => localStorage.getItem('nimaaz-language'))).toBeNull()
  await page.getByRole('link', { name: 'English', exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')
  await expect(page.getByText('Next Prayer', { exact: true })).toBeVisible()
  expect(errors).toEqual([])
})

test('a chosen language is remembered on the screen, and the legal pages stay in English', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('nimaaz-language', 'ur'))
  await page.goto('/?demo=1')
  await expect(page.getByText('اگلی نماز', { exact: true })).toBeVisible()
  await page.goto('/privacy')
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')
})
