// Several managers per mosque. A mosque stays in its owner's documents; the owner lists the email
// addresses of others who may change them, and each of those signs in with their own account.
// Nothing moves, so no existing account has to be migrated. See docs/MANAGERS.md.

export const MAX_MANAGERS = 10

/** The form in which an address is listed, matching what the security rules compare; null if it is not one. */
export function managerEmail(typed: string) {
  const email = typed.trim().toLowerCase()
  return email.length <= 254 && /^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(email) ? email : null
}

export const mosqueLink = (origin: string, mosque: string) => `${origin}/?mosque=${mosque}`

const isUid = (value: unknown): value is string => typeof value === 'string' && /^[A-Za-z0-9]{10,128}$/.test(value)

export function readMosqueLink(search: string) {
  const mosque = new URLSearchParams(search).get('mosque')
  return isUid(mosque) ? mosque : null
}

/** The other mosque this account works on from this device. */
export interface Managing {
  mosque: string
  /** Access has been seen to work, so the mosque can be shown before the server answers. */
  confirmed: boolean
}

export const managingKey = (uid: string) => `nimaaz-managing:${uid}`

export function readManaging(storage: Pick<Storage, 'getItem'>, uid: string): Managing | null {
  try {
    const value = JSON.parse(storage.getItem(managingKey(uid)) ?? 'null') as Partial<Managing> | null
    return value && isUid(value.mosque) && value.mosque !== uid ? { mosque: value.mosque, confirmed: value.confirmed === true } : null
  } catch {
    return null
  }
}
