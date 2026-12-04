import { test, expect } from '@playwright/test'

test('the display keeps the screen awake and takes the lock again when the tab is shown', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { wakeRequests: number; releaseWakeLocks: () => void }
    const locks: { released: boolean }[] = []
    w.wakeRequests = 0
    w.releaseWakeLocks = () => { for (const lock of locks) lock.released = true }
    Object.defineProperty(navigator, 'wakeLock', {
      configurable: true,
      value: {
        request: async () => {
          w.wakeRequests++
          const lock = { released: false, type: 'screen', release: async () => { lock.released = true }, addEventListener() {}, removeEventListener() {} }
          locks.push(lock)
          return lock
        },
      },
    })
  })
  await page.goto('/?demo=1')
  await expect.poll(() => page.evaluate(() => (window as unknown as { wakeRequests: number }).wakeRequests)).toBe(1)
  // Still held: showing the tab again asks for nothing.
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await page.waitForTimeout(100)
  expect(await page.evaluate(() => (window as unknown as { wakeRequests: number }).wakeRequests)).toBe(1)
  // The browser released it while the tab was hidden: it is taken again.
  await page.evaluate(() => {
    (window as unknown as { releaseWakeLocks: () => void }).releaseWakeLocks()
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect.poll(() => page.evaluate(() => (window as unknown as { wakeRequests: number }).wakeRequests)).toBe(2)
})

test('the full screen button enters and leaves full screen', async ({ page }) => {
  await page.goto('/?demo=1')
  await page.getByRole('button', { name: 'Enter full screen', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Exit full screen', exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.fullscreenElement === document.documentElement)).toBe(true)
  await page.getByRole('button', { name: 'Exit full screen', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Enter full screen', exact: true })).toBeVisible()
})
