import { hijriWithOffset } from './calculate.ts'
import type { NextHijriHoliday } from '../types/index.ts'

/**
 * AlAdhan's list of special days (https://api.aladhan.com/v1/specialDays), as [Hijri month, day, name],
 * copied so that holidays follow the mosque's own Hijri date and need no network.
 */
export const SPECIAL_DAYS: readonly (readonly [number, number, string])[] = [
  [1, 1, 'Birth of Khas Muhammad ash-Shirwani ق'],
  [1, 9, 'Urs of Sayyidina Qāsim ibn Muḥammad ibn Abī Bakr ق'],
  [1, 10, 'Ashura'],
  [1, 10, 'Urs of Shaykh Shamsuddin Habīb Allah ق'],
  [1, 10, 'Urs of Shaykh Abū al‑Hassan al‑Kharqāni ق'],
  [1, 10, 'Birth of Imam Rābbani Ahmad Al-Fāruqi As-Sirhindi ق'],
  [1, 14, 'Birth of Khwaja Bahauddin Shah Naqshband ق'],
  [1, 16, 'Birth of Shaykh Jamaluddin al-Ghumuqi al-Husayni ق'],
  [1, 17, 'Urs of Shaykh Muhammad Effendi al‑Yaraghi ق'],
  [1, 19, 'Urs of Shaykh Darwish Muhammad ق'],
  [1, 25, 'Urs of Sayyidina Ali ibn Zayn al-Abidin ق'],
  [2, 1, 'End of the holy months'],
  [2, 5, 'Urs of Shaykh Yaʿqub al-Charkhi (ق)'],
  [2, 12, 'Urs of Shaykh Abdullah Dahlawi (ق)'],
  [2, 17, 'Urs of Imam Rabbani Ahmad al-Faruqi as-Sirhindi (ق)'],
  [2, 28, 'Martyrdom of Sayyidina al-Hassan al-Mujtaba (ر)'],
  [3, 3, 'Urs of Shaykh Bahaʾuddin Shah Naqshband ق'],
  [3, 6, 'Birth of Mawlāna Jalāluddīn Rūmi ق'],
  [3, 9, 'Urs of Shaykh Muhammad al-Masūm ق'],
  [3, 12, 'Mawlid (Birth) al-Nabi ﷺ'],
  [3, 12, 'Veiling of the Prophet Muhammad ﷺ'],
  [3, 12, 'Birth of Mawlana Shaykh Abdullāh al Dāghestāni ق'],
  [3, 12, 'Urs of Shaykh Abu Yāqub Yūsuf al-Hamadāni ق'],
  [3, 12, 'Urs of Shaykh Abdul Khāliq al-Ghujdawāni ق'],
  [3, 12, 'Urs of Mawlāna Ubaydullaāh Ahrār ق'],
  [3, 12, 'Urs of Shaykh Muhammad az-Zāhid ق'],
  [3, 17, 'Urs of Shaykh Mahmūd al-Anjir al-Faghnāwi ق'],
  [3, 17, 'Urs of Shaykh Abu Ahmad as-Sughūri ق'],
  [3, 18, 'Urs of Shaykh Adnān Kabbāni ق'],
  [4, 11, 'Urs of Shaykh Abdul Qadir Jilāni ق'],
  [4, 14, 'Urs of Imām Abu Hamīd al-Ghazzāli ق'],
  [4, 22, 'Urs of Shaykh Muhiyuddīn Ibn al-‘Arabi ق'],
  [5, 27, 'Urs of Shaykh Sharafuddīn ad-Daghestāni ق'],
  [6, 3, 'Urs of Mawlānā Shaykh Hishām Kabbāni ق'],
  [6, 10, 'Urs of Muhammad Bābā as-Samasi ق'],
  [6, 14, 'Urs of Muhammad Bāqi Billāh  ق'],
  [6, 22, 'Urs of Sayyidina Abu Bakr as-Siddiq ر'],
  [7, 1, 'Beginning of the holy months'],
  [7, 6, 'Urs of Hadhrat Shaykh Moīn al-Dīn Chishti (ق)'],
  [7, 8, 'Urs of Mawlāna Shaykh Nāzim al-Haqqāni (ق)'],
  [7, 13, 'Birth of Sayyidina `Ali ibn Abi Talib (ر)'],
  [7, 15, 'Urs of Sayyidina Jāfar as-Sādiq (ق)'],
  [7, 15, 'Urs of Zaynab bint Ali (ر)'],
  [7, 27, 'Lailat-ul-Miraj'],
  [8, 3, 'Birth of Sayyidina Husayn ibn `Ali (ر)'],
  [8, 4, 'Birth of Sayyidina Abbas ibn `Ali (ر)'],
  [8, 5, 'Birth of Sayyidina `Ali ibn Husayn (ر)'],
  [8, 5, 'Urs of Imam Shamil al-Daghestani (ق)'],
  [8, 7, 'Birth of Sayyidina Qasim ibn Hasan (ر)'],
  [8, 11, 'Birth of Sayyidina Ali Akbar ibn Husayn (ر)'],
  [8, 15, 'Lailat-ul-Bara\'at'],
  [8, 15, 'Urs of Sayyidina Abu Yazid al-Bistami (ق)'],
  [8, 22, 'Urs of Muhammad Usman Damani (ق)'],
  [9, 1, '1st Day of Ramadan'],
  [9, 21, 'Lailat-ul-Qadr'],
  [9, 23, 'Lailat-ul-Qadr'],
  [9, 25, 'Lailat-ul-Qadr'],
  [9, 27, 'Lailat-ul-Qadr'],
  [9, 29, 'Lailat-ul-Qadr'],
  [10, 1, 'Eid-ul-Fitr'],
  [10, 3, 'Urs of Hajjah Amina Ādil ق'],
  [10, 13, 'Birth of Imam Bukhārī (ر)'],
  [11, 1, 'Treaty of Hudaybiyya'],
  [11, 2, 'Birth of Muhammad Effendi al-Yaraghi (ق)'],
  [11, 3, 'Birth of Sharafuddin ad-Daghestani (ق)'],
  [11, 7, 'Birth of Ismail Muhammad ash-Shirwani (ق)'],
  [11, 13, 'Urs of Khalid al-Baghdadi (ق)'],
  [11, 18, 'Urs of Ali ar-Ramitani (ق)'],
  [12, 8, 'Hajj'],
  [12, 9, 'Hajj'],
  [12, 9, 'Arafa'],
  [12, 10, 'Eid-ul-Adha'],
  [12, 10, 'Hajj'],
  [12, 10, 'Urs Ismail Muhammad ash-Shirwani ق'],
  [12, 11, 'Hajj'],
  [12, 11, 'Urs of Uthman ibn Affan (3rd Caliph) (ر)'],
  [12, 12, 'Hajj'],
  [12, 13, 'Hajj'],
  [12, 19, 'First time Adhan was called in 622 AD'],
]

// The first listed name of a day is the one shown, as AlAdhan does.
const names = new Map<string, string>()
for (const [month, day, name] of SPECIAL_DAYS) if (!names.has(`${month}-${day}`)) names.set(`${month}-${day}`, name)

const SEARCH_DAYS = 400

/**
 * Today's or the next special day, counted from `date` (today on the mosque's clock) with the mosque's
 * Hijri offset. null where the browser has no Islamic calendar.
 */
export function nextHoliday(date: Date, offset: number): NextHijriHoliday | null {
  for (let daysUntil = 0; daysUntil <= SEARCH_DAYS; daysUntil++) {
    const hijri = hijriWithOffset(new Date(date.getFullYear(), date.getMonth(), date.getDate() + daysUntil), offset)
    if (!hijri) return null
    const name = names.get(`${hijri.month.number}-${Number(hijri.day)}`)
    if (name) return { name, daysUntil }
  }
  return null
}
