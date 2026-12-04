import { t } from '../i18n/index.ts'
import { ServiceError } from '../shared/fetchJson.ts'

/** What to tell someone whose hadith preview failed. */
export function hadithErrorMessage(err: unknown): string {
  const status = err instanceof ServiceError ? err.status : undefined
  if (status === 401 || status === 403) return t('The API key was not accepted. Check the key.')
  if (status === 404) return t('No hadith was found with that number.')
  if (status) return t('The hadith service is not working at the moment. Try again later.')
  return t('The hadith could not be loaded. Check the connection and try again.')
}
