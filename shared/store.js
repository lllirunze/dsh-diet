/**
 * Pure data-contract helpers for the DSH Diet JSON store.
 *
 * The Host half owns the files; this module owns what counts as valid data and
 * how records change. Keeping it free of `node:fs` lets the tests exercise the
 * contract that protects the user's history.
 *
 * @module dsh-diet/shared/store
 */
import { isValidDateKey } from './date.js'

export const SCHEMA_VERSION = 1

/** @typedef {{ code: string, count?: number }} StoreWarning */

/** @param {unknown} value */
function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * A data file that cannot be read as the current contract.
 * `code` is `invalid` (unreadable shape) or `unsupported` (a newer schema).
 */
export class DataIssue extends Error {
  /** @param {'invalid' | 'unsupported'} code @param {string} kind */
  constructor(code, kind) {
    super(code === 'unsupported' ? `unsupported schema in ${kind}` : `invalid ${kind} data`)
    this.name = 'DataIssue'
    this.code = code
    this.kind = kind
  }
}

export const DEFAULT_SETTINGS = Object.freeze({ schemaVersion: SCHEMA_VERSION, planName: '健康打卡' })
export const EMPTY_CHECKINS = Object.freeze({ schemaVersion: SCHEMA_VERSION, records: Object.freeze([]) })
export const EMPTY_WEIGHTS = Object.freeze({ schemaVersion: SCHEMA_VERSION, records: Object.freeze([]) })

/**
 * A weight is a finite positive number with at most one decimal place.
 * @param {unknown} value
 */
export function isValidWeightValue(value) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return false
  return Math.abs(value * 10 - Math.round(value * 10)) < 1e-9
}

/** @typedef {{ startKg: number, targetKg: number, basis: 'morning' | 'evening' | 'latest' }} WeightGoal */

/** Only these three fields can be written by the client or sent back to it. */
export function parseWeightGoal(raw) {
  if (!isPlainObject(raw)) return undefined
  const { startKg, targetKg, basis } = raw
  if (!isValidWeightValue(startKg) || !isValidWeightValue(targetKg) ||
      !Number.isSafeInteger(startKg * 10) || !Number.isSafeInteger(targetKg * 10) || startKg === targetKg ||
      (!isWeightPeriod(basis) && basis !== 'latest')) return undefined
  return { startKg, targetKg, basis }
}

/** Derive progress from the ordered history, not the chart's selected range. */
export function goalProgress(goal, records) {
  if (!goal) return null
  const current = records.findLast(record => goal.basis === 'latest' || record.period === goal.basis)
  if (!current) return { current: null, percent: null, reached: false, remainingKg: null, changeKg: null }

  // Work in tenths so equal weights and rounding boundaries are exact.
  const start = Math.round(goal.startKg * 10)
  const target = Math.round(goal.targetKg * 10)
  const now = Math.round(current.weightKg * 10)
  const direction = Math.sign(target - start)
  const remaining = Math.max(0, direction * (target - now))
  const reached = remaining === 0
  const percent = Math.round((now - start) * 1000 / (target - start)) / 10
  return {
    current,
    percent: reached ? 100 : Math.max(0, Math.min(99.9, percent)),
    reached,
    remainingKg: remaining / 10,
    changeKg: (now - start) / 10,
  }
}

/** @param {unknown} version @param {string} kind */
function assertSchemaVersion(version, kind) {
  if (version === SCHEMA_VERSION) return
  if (typeof version === 'number' && Number.isInteger(version) && version > SCHEMA_VERSION) {
    throw new DataIssue('unsupported', kind)
  }
  throw new DataIssue('invalid', kind)
}

/**
 * @param {unknown} raw
 * @returns {{ value: { schemaVersion: 1, planName: string, weightGoal?: WeightGoal }, warnings: StoreWarning[], migrated: boolean }}
 */
export function parseSettings(raw) {
  if (!isPlainObject(raw)) throw new DataIssue('invalid', 'settings')
  assertSchemaVersion(raw.schemaVersion, 'settings')
  const warnings = []
  let planName = DEFAULT_SETTINGS.planName
  if (typeof raw.planName === 'string' && raw.planName.trim() !== '') {
    planName = raw.planName.trim()
  } else {
    warnings.push({ code: 'missing-plan-name' })
  }
  // Keep unrelated local settings for subsequent writes; stateOf allowlists public fields.
  const value = { ...raw, planName }
  if (raw.weightGoal !== undefined) {
    const goal = parseWeightGoal(raw.weightGoal)
    if (goal) value.weightGoal = goal
    else {
      delete value.weightGoal
      warnings.push({ code: 'invalid-goal' })
    }
  }
  return { value, warnings, migrated: false }
}

/**
 * Accepts the current `{ schemaVersion, records: string[] }` shape and the
 * older array-of-`{ date, createdAt }` shape, which older trials of the plugin
 * may have left behind. Legacy entries are de-duplicated and validated before
 * they are committed.
 * @param {unknown} raw
 * @returns {{ value: { schemaVersion: 1, records: string[] }, warnings: StoreWarning[], migrated: boolean }}
 */
export function parseCheckins(raw) {
  const warnings = []
  const seen = new Set()
  let dropped = 0

  if (Array.isArray(raw)) {
    for (const entry of raw) {
      const date = typeof entry === 'string' ? entry : isPlainObject(entry) ? entry.date : undefined
      if (typeof date !== 'string' || !isValidDateKey(date)) {
        dropped += 1
        continue
      }
      seen.add(date)
    }
    if (seen.size > 0) warnings.push({ code: 'legacy-migrated' })
    if (dropped > 0) warnings.push({ code: 'dropped-checkins', count: dropped })
    return {
      value: { schemaVersion: SCHEMA_VERSION, records: [...seen].sort() },
      warnings,
      migrated: true,
    }
  }

  if (!isPlainObject(raw)) throw new DataIssue('invalid', 'checkins')
  assertSchemaVersion(raw.schemaVersion, 'checkins')
  if (!Array.isArray(raw.records)) throw new DataIssue('invalid', 'checkins')

  for (const entry of raw.records) {
    if (typeof entry !== 'string' || !isValidDateKey(entry)) {
      dropped += 1
      continue
    }
    seen.add(entry)
  }

  if (dropped > 0) warnings.push({ code: 'dropped-checkins', count: dropped })
  return {
    value: { schemaVersion: SCHEMA_VERSION, records: [...seen].sort() },
    warnings,
    migrated: false,
  }
}

/** @param {unknown} value */
function isTimestamp(value) {
  return typeof value === 'string' && value !== '' && !Number.isNaN(Date.parse(value))
}

export function isWeightPeriod(period) {
  return period === 'morning' || period === 'evening'
}

function compareWeights(a, b) {
  if (a.date !== b.date) return a.date < b.date ? -1 : 1
  return Number(a.period === 'evening') - Number(b.period === 'evening')
}

/**
 * Validate the weight store, dropping records whose date, weight, or
 * timestamps violate the contract (with a warning the page surfaces) and
 * keeping only the newest record per date and period. Legacy rows are
 * normalized in memory and written on the next weight mutation.
 * @param {unknown} raw
 * @returns {{ value: { schemaVersion: 1, records: Array<{ date: string, period: string, weightKg: number, createdAt: string, updatedAt: string }> }, warnings: StoreWarning[], migrated: boolean }}
 */
export function parseWeights(raw) {
  if (!isPlainObject(raw)) throw new DataIssue('invalid', 'weights')
  assertSchemaVersion(raw.schemaVersion, 'weights')
  if (!Array.isArray(raw.records)) throw new DataIssue('invalid', 'weights')

  const warnings = []
  const bySlot = new Map()
  let dropped = 0
  let duplicates = 0

  for (const entry of raw.records) {
    if (!isPlainObject(entry)) {
      dropped += 1
      continue
    }
    const { date, period = 'evening', weightKg, createdAt, updatedAt } = entry
    if (
      typeof date !== 'string' ||
      !isValidDateKey(date) ||
      !isWeightPeriod(period) ||
      !isValidWeightValue(weightKg) ||
      !isTimestamp(createdAt) ||
      !isTimestamp(updatedAt)
    ) {
      dropped += 1
      continue
    }
    const record = { date, period, weightKg, createdAt, updatedAt }
    const key = `${date}:${period}`
    const previous = bySlot.get(key)
    if (previous === undefined) {
      bySlot.set(key, record)
      continue
    }
    duplicates += 1
    if (Date.parse(record.updatedAt) >= Date.parse(previous.updatedAt)) bySlot.set(key, record)
  }

  if (dropped > 0) warnings.push({ code: 'dropped-weights', count: dropped })
  if (duplicates > 0) warnings.push({ code: 'duplicate-weights', count: duplicates })
  return {
    value: {
      schemaVersion: SCHEMA_VERSION,
      records: [...bySlot.values()].sort(compareWeights),
    },
    warnings,
    migrated: false,
  }
}

/**
 * Add one checked-in day. Existing dates are a no-op, which makes a rapid
 * double click idempotent.
 * @param {string[]} records
 * @param {string} date
 */
export function addCheckin(records, date) {
  if (!isValidDateKey(date) || records.includes(date)) return { changed: false, records }
  return { changed: true, records: [...records, date].sort() }
}

/** @param {string[]} records @param {string} date */
export function removeCheckin(records, date) {
  if (!records.includes(date)) return { changed: false, records }
  return { changed: true, records: records.filter((entry) => entry !== date) }
}

/**
 * Update only the selected period, preserving the original creation time.
 * @param {Array<{ date: string, period: string, weightKg: number, createdAt: string, updatedAt: string }>} records
 * @param {{ date: string, period?: string, weightKg: number, now: string }} input
 */
export function upsertWeight(records, input) {
  const { date, period = 'evening', weightKg, now } = input
  if (!isValidDateKey(date) || !isWeightPeriod(period) || !isValidWeightValue(weightKg)) return { changed: false, records }
  const index = records.findIndex((record) => record.date === date && record.period === period)
  if (index === -1) {
    return {
      changed: true,
      records: [...records, { date, period, weightKg, createdAt: now, updatedAt: now }].sort(compareWeights),
    }
  }
  const next = records.slice()
  next[index] = { ...records[index], weightKg, updatedAt: now }
  return { changed: true, records: next }
}

export function deleteWeight(records, date, period = 'evening') {
  const next = records.filter((record) => record.date !== date || record.period !== period)
  return { changed: next.length !== records.length, records: next }
}
