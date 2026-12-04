// The server's clock, so the display can warn when a screen's clock is wrong.
export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  res.status(200).json({ now: Date.now() })
}
