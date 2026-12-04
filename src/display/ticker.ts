/** How long one pass of the announcements takes. A fixed time would make a long list race past. */
export function tickerSeconds(announcements: string[]) {
  const length = announcements.reduce((sum, text) => sum + text.length, 0)
  return Math.max(30, Math.round(length * 0.2 + announcements.length * 4))
}
