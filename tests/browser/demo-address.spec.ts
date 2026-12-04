import { test, expect } from '@playwright/test'

test('the demo has its own address, and older links lead to it', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Explore the guest demo', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Guest demo', exact: true })).toBeVisible()
  await expect(page).toHaveURL(/\/demo$/)
  await page.goto('/?demo=1&lang=ur')
  await expect(page).toHaveURL(/\/demo\?lang=ur$/)
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  await page.getByRole('link', { name: 'English', exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Guest demo', exact: true })).toBeVisible()
  await page.goto('/demo/')
  await page.getByRole('link', { name: 'Account sign-in', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Sign In', exact: true })).toBeVisible()
})
