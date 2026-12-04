// `npm run lint`. Types are checked by tsc; these rules look for mistakes tsc does not.
import js from '@eslint/js'
import { defineConfig, globalIgnores } from 'eslint/config'
import reactHooks from 'eslint-plugin-react-hooks'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default defineConfig(
  globalIgnores(['dist/', 'test-results/', '.wrangler/']),
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: { globals: globals.browser },
    plugins: { 'react-hooks': reactHooks },
    rules: { 'react-hooks/rules-of-hooks': 'error', 'react-hooks/exhaustive-deps': 'error' },
  },
  { files: ['server/**/*.js'], languageOptions: { globals: globals.serviceworker } },
  { files: ['*.{js,ts}', 'vite-plugins/**', 'tests/**'], languageOptions: { globals: { ...globals.node, ...globals.browser } } },
)
