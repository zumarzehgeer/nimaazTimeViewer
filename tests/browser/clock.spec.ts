import { test, expect } from '@playwright/test'

const serverNow = new Date('2026-12-04T10:00:00Z')

test('a screen clock 10 minutes fast is reported and can be dismissed', async ({ page }) => {
  await page.clock.install({ time: new Date(serverNow.getTime() + 10 * 60_000) })
  await page.route('**/api/time', (route) => route.fulfill({ json: { now: serverNow.getTime() } }))
  await page.goto('/')
  const alert = page.getByRole('alert').filter({ hasText: "This screen's clock is 10 minutes fast." })
  await expect(alert).toBeVisible()
  await alert.getByRole('button', { name: 'Dismiss' }).click()
  await expect(alert).toHaveCount(0)
})

test('a clock within two minutes shows no warning', async ({ page }) => {
  await page.clock.install({ time: new Date(serverNow.getTime() + 60_000) })
  let asked = false
  await page.route('**/api/time', (route) => { asked = true; return route.fulfill({ json: { now: serverNow.getTime() } }) })
  await page.goto('/')
  await expect.poll(() => asked).toBe(true)
  await page.waitForTimeout(200)
  await expect(page.getByText("This screen's clock")).toHaveCount(0)
})

test('offline, a date that was never set is still reported', async ({ page }) => {
  await page.clock.install({ time: new Date('2020-01-01T08:00:00Z') })
  await page.route('**/api/time', (route) => route.abort())
  await page.goto('/')
  await expect(page.getByRole('alert').filter({ hasText: "This screen's date is set to 2020." })).toBeVisible()
})

test('the guest demo, on its sample clock, never asks', async ({ page }) => {
  let asked = false
  await page.route('**/api/time', (route) => { asked = true; return route.abort() })
  await page.goto('/?demo=1')
  await expect(page.getByRole('heading', { name: 'Guest demo' })).toBeVisible()
  await page.waitForTimeout(200)
  expect(asked).toBe(false)
})
