// The rules between source folders described in docs/ARCHITECTURE.md.
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join, posix } from 'node:path'

const files = readdirSync('src', { recursive: true, encoding: 'utf8' })
  .map((file) => join('src', file).replaceAll('\\', '/'))
  .filter((file) => /\.tsx?$/.test(file))

/** What a file imports as values (type-only imports are erased from the build). */
function imports(file: string) {
  const source = readFileSync(file, 'utf8')
  return [...source.matchAll(/^(?:import|export)\s+(?!type\b)(?:[^'";]*?\sfrom\s+)?['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/gm)]
    .map((match) => match[1] ?? match[2])
}

function resolve(from: string, spec: string) {
  if (!spec.startsWith('.')) return spec
  const base = posix.normalize(posix.join(dirname(from).replaceAll('\\', '/'), spec))
  return [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`].find((path) => /\.\w+$/.test(path) && existsSync(path)) ?? base
}

test('only cloud/ talks to Firestore', () => {
  const offenders = files.filter((file) => !file.startsWith('src/cloud/') && imports(file).includes('firebase/firestore'))
  assert.deepEqual(offenders, [])
})

test('the guest demo and the legal pages load no Firebase code', () => {
  for (const entry of ['src/demo/DemoApp.tsx', 'src/legal/LegalPage.tsx']) {
    const seen = new Set<string>()
    const visit = (file: string) => {
      if (seen.has(file)) return
      seen.add(file)
      assert.doesNotMatch(file, /^firebase|^src\/cloud\//, `${entry} reaches ${file}`)
      if (/^src\/.*\.tsx?$/.test(file)) imports(file).forEach((spec) => visit(resolve(file, spec)))
    }
    visit(entry)
    assert.ok(seen.size > 2, `imports of ${entry} were not followed`)
  }
})
