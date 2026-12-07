import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import ts from 'typescript'
import { ur } from '../../src/i18n/ur.ts'
import { translate } from '../../src/i18n/index.ts'
import { ASR_METHOD_LABELS, SCHOOL_PRESETS } from '../../src/settings/settings.ts'
import { THEME_MODE_LABELS } from '../../src/display/theme.ts'
import { demoSchedule, scenarios } from '../../src/demo/fixtures.ts'

const sources = (dir: string): string[] => readdirSync(dir, { withFileTypes: true })
  .flatMap((entry) => entry.isDirectory() ? sources(join(dir, entry.name)) : /\.tsx?$/.test(entry.name) ? [join(dir, entry.name)] : [])

// Every text written directly into t(…) or tRich(…), including both sides of a condition.
function usedTexts() {
  const texts = new Set<string>()
  const literals = (node: ts.Node) => {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) texts.add(node.text)
    else if (ts.isConditionalExpression(node)) { literals(node.whenTrue); literals(node.whenFalse) }
  }
  for (const file of sources('src')) {
    const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
    const visit = (node: ts.Node) => {
      if (ts.isCallExpression(node) && ['t', 'tRich'].includes(node.expression.getText(source))) literals(node.arguments[0])
      ts.forEachChild(node, visit)
    }
    visit(source)
  }
  return texts
}

// Texts that reach t() through a variable.
const indirect = [
  ...Object.values(SCHOOL_PRESETS).map((preset) => preset.label),
  ...Object.values(ASR_METHOD_LABELS),
  ...Object.values(THEME_MODE_LABELS),
  ...Object.values(scenarios).map((scenario) => scenario.label),
  demoSchedule.method,
  'Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha', 'Imsak', 'Midnight', 'Last Third', "Jumu'ah", 'Jumuah',
  'Muḥarram', 'Ṣafar', 'Rabīʿ al-awwal', 'Rabīʿ al-thānī', 'Jumādá al-ūlá', 'Jumādá al-ākhirah', 'Rajab', 'Shaʿbān',
  'Ramaḍān', 'Shawwāl', 'Dhū al-Qaʿdah', 'Dhū al-Ḥijjah',
  'Your mosque', "Check today's times", "Iqamah and Jumu'ah", 'This screen',
  'Upcoming', 'In effect', 'Replaced', 'Sehri ends', 'Iftar', 'Eid al-Fitr', 'Eid al-Adha',
]

const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort()

test('every screen text has an Urdu entry', () => {
  const used = usedTexts()
  assert.ok(used.size > 300)
  assert.deepEqual([...used, ...indirect].filter((text) => !(text in ur)), [])
})

test('Urdu entries keep the placeholders of their English text', () => {
  for (const [english, urdu] of Object.entries(ur)) assert.deepEqual(placeholders(urdu), placeholders(english), english)
})

test('translation fills placeholders and falls back to English', () => {
  assert.equal(translate('en', 'In {days} days', { days: 3 }), 'In 3 days')
  assert.equal(translate('ur', 'In {days} days', { days: 3 }), '3 دن بعد')
  assert.equal(translate('ur', 'A text nobody translated'), 'A text nobody translated')
})
