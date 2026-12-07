import { test, expect } from '@playwright/test'

test('guest demo stays independent of Firebase, providers and existing browser data', async ({ page }) => {
  const unexpectedRequests: string[] = []
  const errors: string[] = []
  page.on('request', (request) => {
    if (/firebase|googleapis\.com\/(?!css)|aladhan|nominatim|hadithapi|\/api\/hadith|\/assets\/App-/.test(request.url())) unexpectedRequests.push(request.url())
  })
  page.on('pageerror', (error) => errors.push(error.message))
  await page.addInitScript(() => localStorage.setItem('nimaaz-settings', 'existing-account-settings'))
  await page.goto('/?demo=1')
  await expect(page.getByRole('heading', { name: 'Guest demo', exact: true })).toBeVisible()
  await expect(page.getByText('Demo Mosque', { exact: true })).toBeVisible()
  await page.getByLabel('Sample day').selectOption('friday')
  await expect(page.getByText("Jumu'ah", { exact: true }).filter({ visible: true })).toHaveCount(2)
  // Listed as on a mosque screen; the countdown goes to Jumu'ah in its place.
  await expect(page.getByText('Dhuhr', { exact: true }).filter({ visible: true })).toHaveCount(1)
  await page.getByLabel('Sample day').selectOption('overnight')
  await expect(page.getByText('Next Prayer · Tomorrow', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await dialog.getByLabel('Display name').fill('Example Community')
  await dialog.getByLabel('Dhuhr iqamah offset (minutes)').fill('25')
  await dialog.getByRole('button', { name: 'Apply to demo' }).click()
  await expect(page.getByText('Example Community', { exact: true })).toBeVisible()
  await expect(page.getByText('12:55 PM', { exact: true }).filter({ visible: true })).toBeVisible()
  await page.getByRole('button', { name: 'Reset demo', exact: true }).click()
  await expect(page.getByText('Demo Mosque', { exact: true })).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('nimaaz-settings'))).toBe('existing-account-settings')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  expect(unexpectedRequests).toEqual([])
  expect(errors).toEqual([])
})

test('the demo shows a sample hadith with its Arabic, on every sample day', async ({ page }) => {
  await page.goto('/demo')
  await expect(page.getByText('Sahih Bukhari · #6114')).toBeVisible()
  await expect(page.getByText(/the strong is the one who controls himself while in anger/)).toBeVisible()
  await expect(page.locator('p[lang="ar"]')).toContainText('لَيْسَ الشَّدِيدُ بِالصُّرَعَةِ')
  await page.getByLabel('Sample day').selectOption('eidEve')
  await expect(page.getByText('Sahih Bukhari · #6114')).toBeVisible()
})

test('the sample settings close on a click outside, and the offset field can be cleared to type a new number', async ({ page }) => {
  await page.goto('/demo')
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  const dialog = page.getByRole('dialog')
  const offset = dialog.getByLabel('Dhuhr iqamah offset (minutes)')
  await offset.fill('')
  await expect(offset).toHaveValue('')
  await offset.pressSequentially('7')
  await expect(offset).toHaveValue('7')
  // A click inside the dialog keeps it open; one on the backdrop closes it without applying.
  await dialog.getByRole('heading').click()
  await expect(dialog).toBeVisible()
  // Nor does a drag from the backdrop into the form, such as selecting text.
  const heading = (await dialog.getByRole('heading').boundingBox())!
  await page.mouse.move(5, 5)
  await page.mouse.down()
  await page.mouse.move(heading.x + 10, heading.y + 5)
  await page.mouse.up()
  await expect(dialog).toBeVisible()
  await page.mouse.click(5, 5)
  await expect(dialog).toHaveCount(0)
  await expect(page.getByText('12:45 PM', { exact: true }).filter({ visible: true })).toBeVisible()
})

test('the demo controls stay usable over the adhan sample', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-04T09:00:00') })
  await page.goto('/demo')
  await page.getByLabel('Sample day').selectOption('adhan')
  await page.clock.runFor(10_000)
  const alert = page.getByRole('region', { name: 'Prayer alert' })
  await expect(alert).toBeVisible()
  // The message starts below the header, and what it covers cannot be reached with Tab or a click.
  const headerBottom = (await page.locator('header.demo-controls').boundingBox())!
  expect((await alert.boundingBox())!.y).toBeGreaterThanOrEqual(headerBottom.y + headerBottom.height - 1)
  expect(await page.locator('[data-screen-buttons]').evaluate((bar) => bar.closest('[inert]') !== null)).toBe(true)
  await page.getByLabel('Sample day').selectOption('weekday')
  await expect(alert).toHaveCount(0)
  expect(await page.locator('[data-screen-buttons]').evaluate((bar) => bar.closest('[inert]') !== null)).toBe(false)
})

test('theme toggle and settings Escape work with keyboard access', async ({ page }) => {
  await page.goto('/?demo=1')
  await page.getByRole('button', { name: 'Switch to light theme', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Switch to dark theme', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Settings', exact: true })).toBeFocused()
})
