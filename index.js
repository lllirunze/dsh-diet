/**
 * DSH Diet — Host half.
 *
 * Owns the plugin's private local JSON store and the authenticated
 * `/api/diet` route the browser half calls. There is no database, no network
 * request, and no cloud sync: the three files under the user's application
 * data directory are the only source of truth.
 *
 * Writes are serialized, atomic (sibling temp file + rename), and keep the
 * previous valid file as `*.bak`. A damaged file is never replaced silently:
 * the original is moved aside, the page reports it, and a newer schema blocks
 * writes until the plugin is upgraded.
 *
 * @module dsh-diet
 */
import { copyFile, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import path from 'node:path'
import { isValidDateKey, nowIso, todayKey } from './shared/date.js'
import {
  DataIssue,
  DEFAULT_SETTINGS,
  EMPTY_CHECKINS,
  EMPTY_WEIGHTS,
  SCHEMA_VERSION,
  addCheckin,
  deleteWeight,
  goalProgress,
  isWeightPeriod,
  isValidWeightValue,
  parseCheckins,
  parseSettings,
  parseWeightGoal,
  parseWeights,
  removeCheckin,
  upsertWeight,
} from './shared/store.js'

/** The connection service owns browser authentication and Fetch routing. */
export const inject = ['connection']

const ROUTE_PATH = '/api/diet'

const KINDS = /** @type {const} */ (['settings', 'checkins', 'weights'])

const FILE_NAMES = {
  settings: 'settings.json',
  checkins: 'checkins.json',
  weights: 'weights.json',
}

const PARSERS = {
  settings: parseSettings,
  checkins: parseCheckins,
  weights: parseWeights,
}

const DEFAULTS = {
  settings: DEFAULT_SETTINGS,
  checkins: EMPTY_CHECKINS,
  weights: EMPTY_WEIGHTS,
}

const JSON_HEADERS = { 'content-type': 'application/json; charset=utf-8' }

/* ------------------------------------------------------------------ paths */

/** The per-user application data directory for this plugin. */
function dataRoot() {
  if (process.platform === 'win32') {
    const appData = process.env.APPDATA ?? path.join(homedir(), 'AppData', 'Roaming')
    return path.join(appData, 'dsh-diet')
  }
  if (process.platform === 'darwin') {
    return path.join(homedir(), 'Library', 'Application Support', 'dsh-diet')
  }
  return path.join(process.env.XDG_CONFIG_HOME ?? path.join(homedir(), '.config'), 'dsh-diet')
}

const DATA_DIR = path.join(dataRoot(), 'data')

/* ---------------------------------------------------------------- errors */

/** A data file that cannot be served or written without risking user data. */
class WriteConflict extends Error {
  constructor() {
    super('the record changed since it was loaded')
    this.name = 'WriteConflict'
  }
}

class DateRejected extends Error {
  constructor(code) {
    super(code)
    this.name = 'DateRejected'
    this.code = code
  }
}

class StoreBlocked extends Error {
  /** @param {'corrupt' | 'unsupported' | 'io'} code @param {string} kind @param {string} file */
  constructor(code, kind, file) {
    super(
      code === 'unsupported'
        ? `${FILE_NAMES[kind]} uses a newer schema than this plugin supports`
        : code === 'io'
          ? `could not access ${FILE_NAMES[kind]}`
          : `${FILE_NAMES[kind]} could not be read or recovered`,
    )
    this.name = 'StoreBlocked'
    this.code = code
    this.kind = kind
    this.file = file
  }
}

/* ------------------------------------------------------------------ store */

export class DietStore {
  /** @param {string} directory */
  constructor(directory) {
    this.directory = directory
    this.chain = Promise.resolve()
    this.seq = 0
  }

  /** @param {string} kind */
  file(kind) {
    return path.join(this.directory, FILE_NAMES[kind])
  }

  /**
   * Serialize every read and write so two windows can never interleave a
   * read-modify-write cycle on the same file.
   * @template T
   * @param {() => Promise<T>} task
   */
  enqueue(task) {
    const result = this.chain.then(task, task)
    this.chain = result.then(
      () => undefined,
      () => undefined,
    )
    return result
  }

  /**
   * Read and validate one file. Returns `undefined` for a missing file and
   * reports a failure code instead of throwing for a damaged one, because the
   * caller decides whether a backup may recover it.
   * @param {string} kind
   * @param {string} file
   */
  async tryRead(kind, file) {
    let text
    try {
      text = await readFile(file, 'utf8')
    } catch (error) {
      if (error?.code === 'ENOENT') return { ok: false, code: 'missing' }
      return { ok: false, code: 'io' }
    }
    let raw
    try {
      raw = JSON.parse(text)
    } catch {
      return { ok: false, code: 'corrupt' }
    }
    try {
      return { ok: true, parsed: PARSERS[kind](raw) }
    } catch (error) {
      if (error instanceof DataIssue) {
        return { ok: false, code: error.code === 'unsupported' ? 'unsupported' : 'corrupt' }
      }
      return { ok: false, code: 'corrupt' }
    }
  }

  /**
   * Write one store through a sibling temp file, keeping the previous file as
   * `*.bak` before the rename. The rename is atomic on one filesystem.
   * @param {string} kind
   * @param {unknown} value
   */
  async write(kind, value) {
    await mkdir(this.directory, { recursive: true })
    const target = this.file(kind)
    const temp = `${target}.${process.pid}.${++this.seq}.tmp`
    await writeFile(temp, `${JSON.stringify(value, null, 2)}\n`, 'utf8')
    try {
      try {
        await copyFile(target, `${target}.bak`)
      } catch (error) {
        // A missing primary is expected on first install or after a preserved
        // corrupt file. Any other backup failure must block the new commit.
        if (error?.code !== 'ENOENT') throw error
      }
      await rename(temp, target)
    } catch (error) {
      await rm(temp, { force: true }).catch(() => {})
      throw error
    }
  }

  /**
   * Move a damaged original out of the way so recovery never destroys the
   * bytes the user still may want to inspect.
   * @param {string} file
   */
  async preserve(file) {
    const stamp = new Date().toISOString().replace(/[:.]/g, '-')
    const preserved = `${file}.corrupt-${stamp}`
    await rename(file, preserved)
    return preserved
  }

  /**
   * Load one file, recovering from its backup when the primary file is
   * damaged, and committing a legacy migration only after the records pass
   * validation.
   * @param {string} kind
   */
  async loadKind(kind) {
    const file = this.file(kind)
    const primary = await this.tryRead(kind, file)

    if (primary.ok) {
      const { value, warnings, migrated } = primary.parsed
      if (migrated) await this.write(kind, value)
      return { value, warnings: warnings.map((warning) => ({ ...warning, kind })) }
    }

    if (primary.code === 'missing') {
      await this.write(kind, DEFAULTS[kind])
      return { value: DEFAULTS[kind], warnings: [] }
    }

    // A newer schema is never downgraded from an older backup; the user must
    // update the plugin instead.
    if (primary.code === 'io' || primary.code === 'unsupported') {
      throw new StoreBlocked(primary.code, kind, file)
    }

    const backup = await this.tryRead(kind, `${file}.bak`)
    if (!backup.ok) throw new StoreBlocked('corrupt', kind, file)

    await this.preserve(file)
    await this.write(kind, backup.parsed.value)
    return {
      value: backup.parsed.value,
      warnings: [...backup.parsed.warnings, { code: 'recovered', kind }],
    }
  }

  /** Load every store. Must run inside the queue. */
  async readUnlocked() {
    const values = {}
    const warnings = []
    for (const kind of KINDS) {
      const loaded = await this.loadKind(kind)
      values[kind] = loaded.value
      warnings.push(...loaded.warnings)
    }
    return { values, warnings }
  }

  /** Read-only snapshot for the page. */
  snapshot() {
    return this.enqueue(async () => {
      const { values, warnings } = await this.readUnlocked()
      return { values, warnings }
    })
  }

  /** Compare and replace the goal inside the same queue as weight writes. */
  setWeightGoal(goal, expectedGoal) {
    return this.enqueue(async () => {
      const { values, warnings } = await this.readUnlocked()
      const current = values.settings.weightGoal ?? null
      if (!sameGoal(current, expectedGoal)) throw new WriteConflict()
      const changed = !sameGoal(current, goal)
      if (changed) {
        const settings = { ...values.settings }
        if (goal === null) delete settings.weightGoal
        else settings.weightGoal = goal
        await this.write('settings', settings)
        values.settings = settings
      }
      return { values, warnings, changed }
    })
  }

  /**
   * Read, derive, then write exactly one store. The UI only receives a new
   * state after the write succeeded.
   * @param {'checkins' | 'weights'} kind
   * @param {(records: any[]) => { changed: boolean, records: any[] }} change
   */
  mutate(kind, change) {
    return this.enqueue(async () => {
      const { values, warnings } = await this.readUnlocked()
      const previous = values[kind].records
      const next = change(previous)
      if (next.changed) {
        await this.write(kind, { schemaVersion: SCHEMA_VERSION, records: next.records })
        values[kind] = { schemaVersion: SCHEMA_VERSION, records: next.records }
      }
      return { values, warnings, changed: next.changed }
    })
  }
}

const store = new DietStore(DATA_DIR)

/* ---------------------------------------------------------------- helpers */

function sameGoal(a, b) {
  return a?.startKg === b?.startKg && a?.targetKg === b?.targetKg && a?.basis === b?.basis
}

/** @param {unknown} value @param {number} [status] */
function reply(value, status = 200) {
  return new Response(JSON.stringify(value), { status, headers: JSON_HEADERS })
}

/** @param {unknown} error */
function describe(error) {
  return error instanceof Error ? error.message : String(error)
}

/**
 * Read one buffered JSON body without trusting its shape.
 * @param {Request} request
 * @returns {Promise<Record<string, unknown> | undefined>}
 */
async function readPayload(request) {
  try {
    const value = await request.json()
    return typeof value === 'object' && value !== null ? value : undefined
  } catch {
    return undefined
  }
}

/**
 * Build the wire state for the page. Warnings are de-duplicated by code and
 * kind so a repeated read does not multiply the same notice.
 * @param {{ values: Record<string, any>, warnings: Array<{ code: string, kind?: string, count?: number }> }} loaded
 * @param {string} action
 * @param {boolean} changed
 */
function stateOf(loaded, action, changed) {
  const seen = new Set()
  const warnings = []
  for (const warning of loaded.warnings) {
    const key = `${warning.kind ?? ''}:${warning.code}`
    if (seen.has(key)) continue
    seen.add(key)
    warnings.push(warning)
  }
  const { schemaVersion, planName, weightGoal } = loaded.values.settings
  return {
    ok: true,
    action,
    changed,
    today: todayKey(),
    settings: { schemaVersion, planName, weightGoal },
    goalProgress: goalProgress(weightGoal, loaded.values.weights.records),
    checkins: loaded.values.checkins.records,
    supportsWeightPeriods: true,
    weights: loaded.values.weights.records,
    warnings,
  }
}

/* ----------------------------------------------------------------- route */

/**
 * @param {DietStore} dietStore
 * @param {Request} request
 */
async function handle(dietStore, request) {
  if (request.method === 'GET') {
    const loaded = await dietStore.snapshot()
    return reply(stateOf(loaded, 'state', false))
  }

  const payload = await readPayload(request)
  const action = typeof payload?.action === 'string' ? payload.action : ''

  if (action === 'setWeightGoal') {
    const goal = payload.weightGoal === null ? null : parseWeightGoal(payload.weightGoal)
    const expected = payload.expectedGoal === null ? null : parseWeightGoal(payload.expectedGoal)
    if (goal === undefined || expected === undefined) return reply({ ok: false, code: 'invalid-goal' }, 400)
    const loaded = await dietStore.setWeightGoal(goal, expected)
    return reply(stateOf(loaded, action, loaded.changed))
  }

  if (action === 'checkin') {
    const loaded = await dietStore.mutate('checkins', (records) => addCheckin(records, todayKey()))
    return reply(stateOf(loaded, action, loaded.changed))
  }

  if (action === 'undoCheckin') {
    const loaded = await dietStore.mutate('checkins', (records) => removeCheckin(records, todayKey()))
    return reply(stateOf(loaded, action, loaded.changed))
  }

  if (action === 'backfillCheckin') {
    const date = payload?.date
    if (typeof date !== 'string' || !isValidDateKey(date)) {
      return reply({ ok: false, code: 'invalid-date' }, 400)
    }
    const loaded = await dietStore.mutate('checkins', (records) => {
      const today = todayKey()
      if (date >= today) throw new DateRejected(date === today ? 'invalid-date' : 'future-date')
      return addCheckin(records, date)
    })
    return reply(stateOf(loaded, action, loaded.changed))
  }

  if (action === 'saveWeight' || action === 'deleteWeight') {
    const { period = 'evening', weightKg, date: requestedDate } = payload
    if (!isWeightPeriod(period)) return reply({ ok: false, code: 'invalid-period' }, 400)
    if (action === 'saveWeight' && !isValidWeightValue(weightKg)) {
      return reply({ ok: false, code: 'invalid-weight' }, 400)
    }
    // Omitting the date remains compatible with the original today's-weight UI.
    if ((action === 'deleteWeight' || requestedDate !== undefined) &&
        (typeof requestedDate !== 'string' || !isValidDateKey(requestedDate))) {
      return reply({ ok: false, code: 'invalid-date' }, 400)
    }
    const loaded = await dietStore.mutate('weights', (records) => {
      const today = todayKey()
      const date = requestedDate === undefined ? today : requestedDate
      if (date > today) throw new DateRejected('future-date')
      // New clients send the record they edited. Check inside the serialized
      // read/modify/write, not before it, so another window cannot overwrite
      // a newly added, changed, or deleted measurement without noticing.
      if (Object.hasOwn(payload, 'expectedUpdatedAt')) {
        const current = records.find((record) => record.date === date && record.period === period)
        if (
          payload.expectedUpdatedAt !== (current?.updatedAt ?? null) ||
          payload.expectedWeightKg !== (current?.weightKg ?? null)
        ) throw new WriteConflict()
      }
      return action === 'deleteWeight'
        ? deleteWeight(records, date, period)
        : upsertWeight(records, { date, period, weightKg, now: nowIso() })
    })
    return reply(stateOf(loaded, action, loaded.changed))
  }

  return reply({ ok: false, code: 'bad-request' }, 400)
}

/**
 * Build the route handler over one store. Exported so the tests can exercise
 * the wire contract against a temporary directory.
 * @param {DietStore} dietStore
 */
export function createFetchHandler(dietStore) {
  return async (request) => {
    try {
      return await handle(dietStore, request)
    } catch (error) {
      if (error instanceof DateRejected) return reply({ ok: false, code: error.code }, 400)
      if (error instanceof WriteConflict) return reply({ ok: false, code: 'conflict' }, 409)
      if (error instanceof StoreBlocked) {
        return reply(
          {
            ok: false,
            code: error.code,
            kind: error.kind,
            path: error.file,
            message: error.message,
          },
          error.code === 'unsupported' ? 409 : 500,
        )
      }
      return reply({ ok: false, code: 'io', message: describe(error) }, 500)
    }
  }
}

/**
 * @param {import('@deepseek-ai/cordis').Context} ctx
 */
export function apply(ctx) {
  ctx.effect(
    () =>
      ctx.connection.fetch.register({
        path: ROUTE_PATH,
        methods: ['GET', 'POST'],
        requestBody: 'buffered',
        fetch: createFetchHandler(store),
      }),
    'diet: /api/diet route',
  )
}
