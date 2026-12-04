import test from 'node:test'
import assert from 'node:assert/strict'
import { qrPath, upiPaymentLink } from '../../src/shared/support.ts'

test('the UPI link has no amount, so the payer chooses', () => {
  const link = upiPaymentLink('example@upi', 'Example Developer')
  assert.equal(link, 'upi://pay?pa=example%40upi&cu=INR&tn=Support%20Nimaaz%20Time%20Viewer&pn=Example%20Developer')
  assert.doesNotMatch(link, /[?&]am=/)
})

test('the payee name is optional and never written as a plus sign', () => {
  assert.equal(new URL(upiPaymentLink('example@upi', '')).searchParams.has('pn'), false)
  assert.doesNotMatch(upiPaymentLink('example@upi', 'Name With Spaces'), /\+/)
})

test('the QR path covers a square grid with finder patterns in three corners', () => {
  const { size, path } = qrPath(upiPaymentLink('example@upi', 'Example Developer'))
  assert.ok(size >= 21 && (size - 17) % 4 === 0, `size ${size}`)
  for (const corner of ['M0 0h', `M${size - 1} 0h`, `M0 ${size - 1}h`]) assert.ok(path.includes(corner), corner)
})
