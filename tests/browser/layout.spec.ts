import { test, expect } from '@playwright/test'

for (const [width, height] of [[1366, 768], [1280, 720], [1024, 600], [960, 540], [800, 480]]) {
  test(`the prayer cards fit a ${width}x${height} screen and the buttons cover nothing`, async ({ page, isMobile }) => {
    test.skip(isMobile, 'sizes of mosque screens')
    await page.setViewportSize({ width, height })
    await page.goto('/demo')
    await expect(page.getByRole('button', { name: 'Settings', exact: true })).toBeVisible()
    const result = await page.evaluate(() => {
      const shown = (e: Element) => e.getClientRects().length > 0
      const all = [...document.querySelectorAll('[data-prayer-card]')]
      const cards = all.filter(shown)
      const column = cards[0].parentElement!.getBoundingClientRect()
      const buttons = document.querySelector('button[title="Settings"]')!.parentElement!.getBoundingClientRect()
      const boxes = cards.map((card) => card.getBoundingClientRect())
      return {
        // The narrow screen's list, hidden here, holds every time: the column must too.
        leftOut: all.length - 2 * cards.length,
        twoColumns: boxes[0].left > innerWidth / 2,
        outside: boxes.filter((b) => b.top < column.top - 1 || b.bottom > column.bottom + 1).length,
        tallerThanScreen: column.height > innerHeight,
        covered: boxes.filter((b) => b.left < buttons.right && buttons.left < b.right && b.top < buttons.bottom && buttons.top < b.bottom).length,
      }
    })
    expect(result).toEqual({ leftOut: 0, twoColumns: true, outside: 0, tallerThanScreen: false, covered: 0 })
  })

  test(`an Eid announcement leaves the buttons clear on a ${width}x${height} screen`, async ({ page, isMobile }) => {
    test.skip(isMobile, 'sizes of mosque screens')
    await page.setViewportSize({ width, height })
    await page.goto('/demo')
    await page.getByLabel('Sample day').selectOption('eidEve')
    await expect(page.getByRole('region', { name: 'Eid al-Fitr prayer' }).filter({ visible: true }).first()).toBeVisible()
    const covered = await page.evaluate(() => {
      const bar = document.querySelector('button[title="Settings"]')!.parentElement!.getBoundingClientRect()
      return [...document.querySelectorAll('.fill-slot, .fill-slot > *')].map((e) => e.getBoundingClientRect())
        .filter((b) => b.height > 0 && b.left < bar.right && bar.left < b.right && b.top < bar.bottom - 1 && bar.top < b.bottom - 1).length
    })
    expect(covered).toBe(0)
    if (width >= 1024 && height >= 600) {
      // In view as the page opens, above the ticker.
      const button = await page.getByRole('button', { name: 'Settings', exact: true }).boundingBox()
      expect(button!.y + button!.height).toBeLessThanOrEqual(height - 20)
    }
  })
}

test('the screen buttons show only around the mosque name, or just after a key press', async ({ page, isMobile }) => {
  test.skip(isMobile, 'on a phone they stay in place')
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('/demo')
  const buttons = page.locator('[data-screen-buttons]')
  await expect(buttons).toHaveCSS('opacity', '0')
  await page.mouse.move(900, 500)
  await expect(buttons).toHaveCSS('opacity', '0')
  await page.getByText('Demo Mosque', { exact: true }).hover()
  await expect(buttons).toHaveCSS('opacity', '1')
  // A clicked button stays selected: it must not keep the buttons on the screen.
  await page.getByRole('button', { name: 'Switch to light theme' }).click()
  await page.mouse.move(900, 500)
  await expect(buttons).toHaveCSS('opacity', '0')
  await page.keyboard.press('Tab')
  await expect(buttons).toHaveCSS('opacity', '1')
  await expect(buttons).toHaveCSS('opacity', '0', { timeout: 10_000 })
})

test('on a touch screen the first tap only brings up the screen buttons', async ({ browser, isMobile, baseURL }) => {
  test.skip(isMobile, 'a large touch screen')
  const context = await browser.newContext({ baseURL, hasTouch: true, isMobile: true, viewport: { width: 1280, height: 720 } })
  const page = await context.newPage()
  await page.goto('/demo')
  const buttons = page.locator('[data-screen-buttons]')
  await expect(buttons).toHaveCSS('opacity', '0')
  const theme = page.getByRole('button', { name: 'Switch to light theme' })
  const spot = (await theme.boundingBox())!
  await page.touchscreen.tap(spot.x + spot.width / 2, spot.y + spot.height / 2)
  await expect(buttons).toHaveCSS('opacity', '1')
  await page.touchscreen.tap(spot.x + spot.width / 2, spot.y + spot.height / 2)
  await expect(page.getByRole('button', { name: 'Switch to dark theme' })).toBeVisible()
  await context.close()
})

test('a button reached by keyboard does not stay selected once the buttons have gone', async ({ page, isMobile }) => {
  test.skip(isMobile, 'on a phone they stay in place')
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('/demo')
  const settings = page.getByRole('button', { name: 'Settings', exact: true })
  await expect(settings).toBeVisible()
  await page.keyboard.press('Shift')
  await settings.focus()
  await expect(page.locator('[data-screen-buttons]')).toHaveCSS('opacity', '1')
  await expect(settings).not.toBeFocused({ timeout: 15_000 })
  await expect(page.locator('[data-screen-buttons]')).toHaveCSS('opacity', '0')
})

for (const [width, height] of [[1707, 879], [800, 480]]) {
  test(`a long mosque name is never covered by the screen buttons at ${width}x${height}`, async ({ page, isMobile }) => {
    test.skip(isMobile, 'sizes of mosque screens')
    await page.setViewportSize({ width, height })
    await page.goto('/demo')
    await page.getByRole('button', { name: 'Settings', exact: true }).click()
    await page.getByLabel('Display name').fill('Jamia Masjid Hazrat Sheikh Noor-ud-Din Wali Community Centre')
    await page.getByRole('button', { name: 'Apply to demo' }).click()
    const name = page.getByText('Jamia Masjid Hazrat', { exact: false }).first()
    await name.hover()
    const covered = await name.evaluate((p) => {
      const range = document.createRange()
      range.selectNodeContents(p)
      const bar = document.querySelector('[data-screen-buttons]')!.getBoundingClientRect()
      return [...range.getClientRects()].filter((r) => r.left < bar.right - 1 && bar.left < r.right - 1 && r.top < bar.bottom - 3 && bar.top < r.bottom - 3).length
    })
    expect(covered).toBe(0)
  })
}

test('a mouse-clicked screen button does not stay selected once the pointer has gone', async ({ page, isMobile }) => {
  test.skip(isMobile, 'on a phone they stay in place')
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('/demo')
  await page.getByText('Demo Mosque', { exact: true }).hover()
  await page.getByRole('button', { name: 'Switch to light theme' }).click()
  await page.mouse.move(900, 500)
  await expect(page.locator('[data-screen-buttons] button:focus')).toHaveCount(0)
})

test('a click with the keyboard is never taken for the tap that brings the buttons up', async ({ browser, isMobile, baseURL }) => {
  test.skip(isMobile, 'a large touch screen')
  const context = await browser.newContext({ baseURL, hasTouch: true, isMobile: true, viewport: { width: 1280, height: 720 } })
  const page = await context.newPage()
  await page.goto('/demo')
  await expect(page.getByRole('button', { name: 'Settings', exact: true })).toBeAttached()
  // A drag that begins on the unseen buttons is no tap, and must not leave its mark.
  await page.evaluate(() => document.querySelector('.group')!.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch' })))
  await page.waitForTimeout(500)
  await page.getByRole('button', { name: 'Settings', exact: true }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog')).toBeVisible()
  await context.close()
})

test('typing in Settings does not bring up the screen buttons', async ({ page, isMobile }) => {
  test.skip(isMobile, 'on a phone they stay in place')
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('/demo')
  const buttons = page.locator('[data-screen-buttons]')
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.mouse.move(900, 600)
  await page.getByRole('dialog').getByLabel('Display name').pressSequentially(' typed')
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click()
  await expect(buttons).toHaveCSS('opacity', '0')
})

test('prayer cards are all the same height, in Urdu too', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the column of a mosque screen')
  await page.setViewportSize({ width: 1366, height: 768 })
  for (const address of ['/demo', '/demo?lang=ur']) {
    await page.goto(address)
    await expect(page.locator('[data-prayer-card]').filter({ visible: true }).first()).toBeVisible()
    const heights = await page.evaluate(() => [...new Set([...document.querySelectorAll('[data-prayer-card]')]
      .filter((card) => card.getClientRects().length).map((card) => Math.round(card.getBoundingClientRect().height)))])
    expect(heights, address).toHaveLength(1)
  }
})
