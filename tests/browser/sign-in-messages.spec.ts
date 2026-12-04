import { test, expect, type Page } from '@playwright/test'

test.use({ serviceWorkers: 'block' })

/** The sign-in screen, with the sign-in service answering every request with this error. */
async function signInScreen(page: Page, status: number, message: string) {
  const requests: string[] = []
  await page.route(/identitytoolkit|securetoken/, (route) => {
    requests.push(route.request().url())
    return route.fulfill({
      status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' },
      body: JSON.stringify({ error: { code: status, message } }),
    })
  })
  await page.goto('/')
  return requests
}

async function signIn(page: Page, email: string, password: string) {
  await page.locator('input[type=email]').fill(email)
  await page.locator('input[type=password]').fill(password)
  await page.getByRole('button', { name: 'Sign In', exact: true }).click()
}

for (const [name, status, message, shown] of [
  ['a wrong password', 400, 'INVALID_LOGIN_CREDENTIALS', 'Incorrect email or password.'],
  ['a refused web address', 403, 'Permission denied on the service.', 'The sign-in service refused this web address.'],
  ['too many attempts', 400, 'TOO_MANY_ATTEMPTS_TRY_LATER', 'Too many attempts. Please try again later.'],
  ['a disabled account', 400, 'USER_DISABLED', 'This account has been disabled.'],
] as const) {
  test(`sign-in explains ${name}`, async ({ page }) => {
    await signInScreen(page, status, message)
    await signIn(page, 'someone@example.invalid', 'not-a-real-password')
    await expect(page.getByRole('alert')).toContainText(shown)
  })
}

test('sign-in asks for a missing email or password without contacting the service', async ({ page }) => {
  const requests = await signInScreen(page, 400, 'MISSING_PASSWORD')
  await signIn(page, '', '')
  await expect(page.getByRole('alert')).toHaveText('Please enter your email address.')
  await signIn(page, 'someone@example.invalid', '')
  await expect(page.getByRole('alert')).toHaveText('Please enter your password.')
  expect(requests.filter((url) => url.includes('signInWithPassword'))).toEqual([])
})
