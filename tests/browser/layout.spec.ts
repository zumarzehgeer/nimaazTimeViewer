import { test, expect } from '@playwright/test'

for (const [width, height] of [[1366, 768], [1280, 720], [1024, 600], [960, 540], [800, 480]]) {
  test(`the prayer cards fit a ${width}x${height} screen and the buttons cover nothing`, async ({ page, isMobile }) => {
    test.skip(isMobile, 'sizes of mosque screens')
    await page.setViewportSize({ width, height })
    await page.goto('/demo')
    await expect(page.getByRole('button', { name: 'Settings', exact: true })).toBeVisible()
    const result = await page.evaluate(() => {
      const shown = (e: Element) => e.getClientRects().length > 0
      const cards = [...document.querySelectorAll('div.border.transition-all')].filter(shown)
      const column = cards[0].parentElement!.getBoundingClientRect()
      const buttons = document.querySelector('button[title="Settings"]')!.parentElement!.getBoundingClientRect()
      const boxes = cards.map((card) => card.getBoundingClientRect())
      return {
        twoColumns: boxes[0].left > innerWidth / 2,
        outside: boxes.filter((b) => b.top < column.top - 1 || b.bottom > column.bottom + 1).length,
        tallerThanScreen: column.height > innerHeight,
        covered: boxes.filter((b) => b.left < buttons.right && buttons.left < b.right && b.top < buttons.bottom && buttons.top < b.bottom).length,
      }
    })
    expect(result).toEqual({ twoColumns: true, outside: 0, tallerThanScreen: false, covered: 0 })
  })
}
