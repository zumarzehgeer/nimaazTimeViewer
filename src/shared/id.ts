/** An id for a list entry. crypto.randomUUID is missing in older TV browsers and on plain http. */
export const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
