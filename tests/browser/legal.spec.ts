import { test, expect } from '@playwright/test'

for (const [path, heading, other] of [['/privacy', 'Privacy notice', 'Terms of use'], ['/terms', 'Terms of use', 'Privacy notice']]) {
  test(`${path} opens without Firebase and links to the other page`, async ({ page }) => {
    const firebaseRequests: string[] = []
    const errors: string[] = []
    page.on('request', (request) => { if (/firebase|identitytoolkit|firestore/.test(request.url())) firebaseRequests.push(request.url()) })
    page.on('pageerror', (error) => errors.push(error.message))
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible()
    await expect(page).toHaveTitle(`${heading} · Nimaaz Time Viewer`)
    // No contact email is configured in tests, so the page points to public issues and warns about personal details.
    await expect(page.getByRole('link', { name: 'GitHub page' })).toHaveAttribute('href', /\/issues$/)
    await expect(page.getByText(/never include your email address/)).toBeVisible()
    await page.getByRole('link', { name: other, exact: true }).first().click()
    await expect(page.getByRole('heading', { level: 1, name: other })).toBeVisible()
    expect(firebaseRequests).toEqual([])
    expect(errors).toEqual([])
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  })
}
