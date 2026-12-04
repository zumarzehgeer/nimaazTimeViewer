import { useEffect, useState } from 'react'
import { IconX } from '@tabler/icons-react'
import { removeScreen, reportScreen, watchScreens } from '../cloud/accountStore'
import { MAX_SCREEN_NAME, readThisScreen, screenName, screenStatus, thisScreenKey, type Screen, type ThisScreen } from './screens'
import { newId } from '../shared/id'
import { t } from '../i18n'

interface Props {
  uid: string
  inputCls: string
  rowBg: string
  mutedText: string
}

const failed = (err: unknown) => console.error('Could not update the screen list', err)

/** Marks this device as a mosque screen, and lists every screen with when it was last heard from. */
export function ScreenStatus({ uid, inputCls, rowBg, mutedText }: Props) {
  const [mine, setMine] = useState<ThisScreen | null>(() => readThisScreen(localStorage, uid))
  const [name, setName] = useState(mine?.name ?? '')
  const [screens, setScreens] = useState<Screen[] | null>(null)
  const [now, setNow] = useState(Date.now)

  useEffect(() => watchScreens(uid, setScreens, failed), [uid])
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(timer)
  }, [])

  const keep = (screen: ThisScreen) => {
    setMine(screen)
    setName(screen.name)
    try { localStorage.setItem(thisScreenKey(uid), JSON.stringify(screen)) } catch { /* it will not be remembered */ }
    reportScreen(uid, screen).catch(failed)
  }
  const forget = () => {
    if (!mine) return
    setMine(null)
    try { localStorage.removeItem(thisScreenKey(uid)) } catch { /* nothing stored */ }
    removeScreen(uid, mine.id).catch(failed)
  }

  return (
    <div className="flex flex-col gap-2 text-sm">
      <p className={`text-xs ${mutedText}`}>{t('Mark the device in the mosque as a screen, and you can check from your phone that it is still running. Applies at once.')}</p>
      <label className="flex items-center gap-2 text-xs font-semibold">
        <input
          type="checkbox"
          checked={mine !== null}
          onChange={(e) => (e.target.checked ? keep({ id: newId(), name: screenName(name) || t('Main screen') }) : forget())}
          className="accent-[#11999e]"
        />
        {t('This device is a mosque screen')}
      </label>
      {mine && (
        <input
          aria-label={t('Name of this screen')}
          value={name}
          maxLength={MAX_SCREEN_NAME}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => { if (screenName(name) && screenName(name) !== mine.name) keep({ ...mine, name: screenName(name) }); else setName(mine.name) }}
          className={inputCls}
        />
      )}
      {screens && screens.length > 0 && (
        <ul className="flex flex-col gap-2" aria-label={t('Mosque screens')}>
          {screens.map((screen) => {
            const status = screenStatus(screen, now)
            return (
              <li key={screen.id} className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs ${rowBg}`}>
                <span aria-hidden="true" className={`h-2 w-2 flex-shrink-0 rounded-full ${status.online ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{screen.name}{screen.id === mine?.id ? ` ${t('(this device)')}` : ''}</span>
                  <span className={mutedText}>{status.text}</span>
                </span>
                {screen.id !== mine?.id && (
                  <button type="button" aria-label={t('Remove screen {name}', { name: screen.name })} onClick={() => { removeScreen(uid, screen.id).catch(failed) }} className={`rounded p-1 ${mutedText} hover:text-red-500`}>
                    <IconX size={13} />
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
