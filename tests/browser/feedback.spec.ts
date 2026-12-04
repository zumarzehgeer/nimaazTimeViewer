import { test, expect } from '@playwright/test'

const FEEDBACK = 'https://github.com/zumarzehgeer/nimaazTimeViewer/issues/new?template=feedback.yml'

test('feedback opens the public issue form from sign-in and the demo', async ({ page }) => {
  await page.goto('/')
  const signInLink = page.getByRole('link', { name: 'Feedback', exact: true })
  await expect(signInLink).toHaveAttribute('href', FEEDBACK)
  await expect(signInLink).toHaveAttribute('target', '_blank')
  await page.goto('/?demo=1')
  await expect(page.getByRole('link', { name: 'Feedback', exact: true })).toHaveAttribute('href', FEEDBACK)
})
