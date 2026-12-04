import { test, expect } from '@playwright/test'

test('a screen that fails to load says so and offers a reload; no report is sent unless turned on', async ({ page }) => {
  const reports: string[] = []
  page.on('request', (request) => { if (request.url().includes('/api/errors')) reports.push(request.url()) })
  await page.route(/\/assets\/DemoApp-[^/]+\.js$/, (route) => route.abort())
  await page.goto('/?demo=1')
  await expect(page.getByRole('alert')).toContainText('Something went wrong on this screen.')
  await page.unroute(/\/assets\/DemoApp-[^/]+\.js$/)
  await page.getByRole('button', { name: 'Reload now', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Guest demo' })).toBeVisible()
  expect(reports).toEqual([])
})
