import qrcode from 'qrcode-generator'

/**
 * A UPI payment request with no amount, so the payer chooses. Every value is
 * percent-encoded, so the QR code only ever carries ASCII.
 */
export function upiPaymentLink(upiId: string, payeeName: string) {
  const params = new URLSearchParams({ pa: upiId, cu: 'INR', tn: 'Support Nimaaz Time Viewer' })
  if (payeeName) params.set('pn', payeeName)
  return `upi://pay?${params.toString().replace(/\+/g, '%20')}`
}

/** One SVG path drawing the dark modules of a QR code, with the module count for the viewBox. */
export function qrPath(text: string) {
  const qr = qrcode(0, 'M')
  qr.addData(text)
  qr.make()
  const size = qr.getModuleCount()
  let path = ''
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      if (qr.isDark(row, col)) path += `M${col} ${row}h1v1h-1z`
    }
  }
  return { size, path }
}
