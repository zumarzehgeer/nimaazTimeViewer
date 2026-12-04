// Signing a TV in from a phone. The TV makes a key pair and shows its public key in a QR code; the
// phone encrypts the account's sign-in to that key. The key travels from screen to camera, never
// through the server, so the relayed message can only be read by that TV. See docs/TV-PAIRING.md.

export const PAIRING_MINUTES = 5
/** Letters and digits that are not mistaken for each other. */
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
export const CODE_LENGTH = 6

export interface Sealed {
  sender: string
  iv: string
  data: string
}

export interface SignInSecret {
  email: string
  password: string
}

const ECDH = { name: 'ECDH', namedCurve: 'P-256' } as const
const encoder = new TextEncoder()

function toBase64Url(bytes: ArrayBuffer | Uint8Array) {
  return btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(text: string) {
  return Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
}

export function newPairingId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')
}

/** The private key cannot be exported, and is gone when the page closes. */
export async function createTvKeys() {
  const pair = await crypto.subtle.generateKey(ECDH, false, ['deriveBits'])
  return { privateKey: pair.privateKey, publicKey: toBase64Url(await crypto.subtle.exportKey('raw', pair.publicKey)) }
}

/** Shown on the TV and typed on the phone, so the person approving is looking at that screen. */
export async function confirmationCode(id: string, publicKey: string) {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(`${id}.${publicKey}`)))
  return Array.from(digest.slice(0, CODE_LENGTH), (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join('')
}

export const sameCode = (typed: string, code: string) => typed.replace(/\s/g, '').toUpperCase() === code

/** The key is after "#", which browsers do not send to any server. */
export const pairingLink = (origin: string, id: string, publicKey: string) => `${origin}/?pair=${id}#k=${publicKey}`

export function readPairingLink(search: string, hash: string): { id: string; publicKey: string } | null {
  const id = new URLSearchParams(search).get('pair') ?? ''
  const publicKey = new URLSearchParams(hash.replace(/^#/, '')).get('k') ?? ''
  return /^[0-9a-f]{32}$/.test(id) && /^[A-Za-z0-9_-]{87}$/.test(publicKey) ? { id, publicKey } : null
}

async function sharedKey(privateKey: CryptoKey, publicKey: string, id: string, use: 'encrypt' | 'decrypt') {
  const other = await crypto.subtle.importKey('raw', fromBase64Url(publicKey), ECDH, false, [])
  const bits = await crypto.subtle.deriveBits({ name: 'ECDH', public: other }, privateKey, 256)
  const material = await crypto.subtle.importKey('raw', bits, 'HKDF', false, ['deriveKey'])
  return crypto.subtle.deriveKey(
    { name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(), info: encoder.encode(`nimaaz-pairing:${id}`) },
    material, { name: 'AES-GCM', length: 256 }, false, [use],
  )
}

export async function seal(tvPublicKey: string, id: string, secret: SignInSecret): Promise<Sealed> {
  const mine = await crypto.subtle.generateKey(ECDH, false, ['deriveBits'])
  const key = await sharedKey(mine.privateKey, tvPublicKey, id, 'encrypt')
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoder.encode(JSON.stringify(secret)))
  return { sender: toBase64Url(await crypto.subtle.exportKey('raw', mine.publicKey)), iv: toBase64Url(iv), data: toBase64Url(data) }
}

/** Throws if the message was not made for this key and pairing, or was changed on the way. */
export async function unseal(privateKey: CryptoKey, id: string, sealed: Sealed): Promise<SignInSecret> {
  const key = await sharedKey(privateKey, sealed.sender, id, 'decrypt')
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromBase64Url(sealed.iv) }, key, fromBase64Url(sealed.data))
  const secret = JSON.parse(new TextDecoder().decode(plain)) as Partial<SignInSecret>
  if (typeof secret.email !== 'string' || typeof secret.password !== 'string') throw new Error('Not a sign-in')
  return { email: secret.email, password: secret.password }
}
