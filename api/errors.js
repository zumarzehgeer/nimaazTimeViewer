// Writes an anonymous error report from the app to the server log (see src/shared/errorReport.ts).
export default function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Method not allowed' })
  }
  const { message, stack, path } = req.body ?? {}
  if (typeof message !== 'string' || JSON.stringify(req.body).length > 4096) return res.status(400).end()
  console.error('[app-error]', JSON.stringify({ message, stack: String(stack ?? ''), path: String(path ?? '') }))
  res.status(204).end()
}
