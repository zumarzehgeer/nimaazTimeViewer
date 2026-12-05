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
      return [...document.querySelectorAll('.demo-info')].map((e) => e.parentElement!.getBoundingClientRect())
        .concat([...document.querySelectorAll('.demo-info')].map((e) => e.getBoundingClientRect()))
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
