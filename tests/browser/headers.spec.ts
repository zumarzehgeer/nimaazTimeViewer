import { expect, test } from '@playwright/test'

test('the app runs under its content security policy without violations', async ({ page }) => {
  const violations: string[] = []
  await page.exposeFunction('reportViolation', (text: string) => violations.push(text))
  await page.addInitScript(() => document.addEventListener('securitypolicyviolation', (e) =>
    (window as unknown as { reportViolation: (t: string) => void }).reportViolation(`${e.violatedDirective} ${e.blockedURI}`)))
  await page.route(/^https:\/\/(?!fonts\.)/, (route) => route.abort())
  for (const path of ['/', '/?demo=1', '/?demo=1&lang=ur', '/privacy']) {
    const response = await page.goto(path)
    expect(response!.headers()['content-security-policy']).toContain("default-src 'self'")
    await expect(page.locator('#root')).not.toBeEmpty()
    await page.waitForLoadState('networkidle')
  }
  expect(violations).toEqual([])
})
