/**
 * Local natural-date helpers shared by the Host half and its tests.
 *
 * Date keys are always the user's local `YYYY-MM-DD`, never a UTC slice of an
 * ISO timestamp: after travel or a time-zone change an existing key must keep
 * naming the same day it named when it was recorded.
 *
 * @module dsh-diet/shared/date
 */

/** @param {number} value */
export function pad2(value) {
  return String(value).padStart(2, '0')
}

/**
 * The local date key of one Date.
 * @param {Date} [date]
 */
export function keyOfDate(date = new Date()) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

/** The local date key for right now. */
export function todayKey(now = new Date()) {
  return keyOfDate(now)
}

/**
 * True when the string is a real calendar day written as `YYYY-MM-DD`.
 * Rejects overflow days such as 2026-02-30 and leap-day mistakes.
 * @param {unknown} value
 */
export function isValidDateKey(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  if (year < 1 || year > 9999 || month < 1 || month > 12 || day < 1 || day > 31) return false
  const date = new Date(0)
  date.setFullYear(year, month - 1, day)
  date.setHours(0, 0, 0, 0)
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
}

/**
 * Split one valid date key into its numeric parts. The caller is responsible
 * for validating first; parsing a key that already passed validation never
 * fails.
 * @param {string} key
 */
export function partsOfDateKey(key) {
  const [year, month, day] = key.split('-').map(Number)
  return { year, month, day }
}

/** A Date at local midnight for one date key. */
export function dateOfKey(key) {
  const { year, month, day } = partsOfDateKey(key)
  const date = new Date(0)
  date.setFullYear(year, month - 1, day)
  date.setHours(0, 0, 0, 0)
  return date
}

/**
 * Add whole natural days to a date key. Uses a calendar Date so month, year,
 * leap-year, and DST boundaries all resolve correctly.
 * @param {string} key
 * @param {number} days
 */
export function addDays(key, days) {
  const { year, month, day } = partsOfDateKey(key)
  const date = new Date(0)
  date.setFullYear(year, month - 1, day + days)
  date.setHours(0, 0, 0, 0)
  return keyOfDate(date)
}

/**
 * Days between two keys, computed in UTC so daylight-saving transitions never
 * produce a fractional day.
 * @param {string} from
 * @param {string} to
 */
export function daysBetween(from, to) {
  const a = dateOfKey(from)
  const b = dateOfKey(to)
  return Math.round((b.getTime() - a.getTime()) / 86_400_000)
}

/**
 * Number of days in one calendar month. `month` is 1-based.
 * @param {number} year
 * @param {number} month
 */
export function daysInMonth(year, month) {
  const date = new Date(0)
  date.setFullYear(year, month, 0)
  date.setHours(0, 0, 0, 0)
  return date.getDate()
}

/** ISO 8601 UTC timestamp for right now. */
export function nowIso() {
  return new Date().toISOString()
}
