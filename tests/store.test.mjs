import assert from 'node:assert/strict'
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import test from 'node:test'

import { addDays, daysInMonth, isValidDateKey, todayKey } from '../shared/date.js'
import {
  DataIssue,
  addCheckin,
  deleteWeight,
  goalProgress,
  isValidWeightValue,
  parseCheckins,
  parseSettings,
  parseWeights,
  removeCheckin,
  upsertWeight,
} from '../shared/store.js'
import { DietStore, apply, createFetchHandler } from '../index.js'

/* ------------------------------------------------------------- date keys */

test('date keys are real local calendar days', () => {
  assert.equal(isValidDateKey('2024-02-29'), true, 'leap day')
  assert.equal(isValidDateKey('2026-02-29'), false, 'non-leap day')
  assert.equal(isValidDateKey('2026-04-31'), false, 'April has 30 days')
  assert.equal(isValidDateKey('2026-13-01'), false)
  assert.equal(isValidDateKey('2026-00-10'), false)
  assert.equal(isValidDateKey('2026-1-1'), false, 'must be padded')
  assert.equal(isValidDateKey('2026-12-10T00:00:00Z'), false, 'no timestamps')
  assert.equal(isValidDateKey(20260101), false)

  assert.equal(addDays('2026-12-31', 1), '2027-01-01')
  assert.equal(addDays('2024-02-28', 1), '2024-02-29')
  assert.equal(addDays('2025-02-28', 1), '2025-03-01')
  assert.equal(addDays('2026-03-01', -1), '2026-02-28')
  assert.equal(daysInMonth(2024, 2), 29)
  assert.equal(daysInMonth(2026, 2), 28)
  assert.equal(daysInMonth(2026, 12), 31)

  assert.match(todayKey(), /^\d{4}-\d{2}-\d{2}$/)
})

/* ---------------------------------------------------------------- weight */

test('weight validation accepts one-decimal positive values only', () => {
  for (const value of [0.1, 1, 77.2, 999.9]) assert.equal(isValidWeightValue(value), true, String(value))
  for (const value of [0, -1, 77.25, 77.2000001, Number.NaN, Infinity, '77.2', null, undefined]) {
    assert.equal(isValidWeightValue(value), false, String(value))
  }
})

/* -------------------------------------------------------------- settings */

test('settings default the plan name and refuse a newer schema', () => {
  assert.deepEqual(parseSettings({ schemaVersion: 1, planName: '健康打卡' }).value, {
    schemaVersion: 1,
    planName: '健康打卡',
  })
  assert.deepEqual(parseSettings({ schemaVersion: 1 }).warnings, [{ code: 'missing-plan-name' }])
  assert.throws(
    () => parseSettings({ schemaVersion: 2 }),
    (error) => error instanceof DataIssue && error.code === 'unsupported',
  )
  assert.throws(
    () => parseSettings([]),
    (error) => error instanceof DataIssue && error.code === 'invalid',
  )
})

test('goals measure signed change, clamp progress and distinguish missing data from zero', () => {
  const loss = { startKg: 80, targetKg: 70, basis: 'morning' }
  const gain = { startKg: 70, targetKg: 73, basis: 'latest' }
  const morning = { period: 'morning', weightKg: 76.2 }
  const evening = { period: 'evening', weightKg: 71 }
  assert.equal(goalProgress(undefined, [morning]), null)
  assert.deepEqual(goalProgress(loss, [evening]), {
    current: null, percent: null, reached: false, remainingKg: null, changeKg: null,
  })
  assert.deepEqual(goalProgress(loss, [morning, evening]), {
    current: morning, percent: 38, reached: false, remainingKg: 6.2, changeKg: -3.8,
  })
  assert.deepEqual(goalProgress(gain, [morning, evening]), {
    current: evening, percent: 33.3, reached: false, remainingKg: 2, changeKg: 1,
  })
  for (const [goal, weightKg, percent, remainingKg, reached] of [
    [loss, 81.2, 0, 11.2, false], [loss, 80, 0, 10, false], [loss, 70, 100, 0, true],
    [loss, 69.9, 100, 0, true], [gain, 69, 0, 4, false], [gain, 73.1, 100, 0, true],
    [{ ...loss, startKg: 300 }, 70.1, 99.9, 0.1, false],
  ]) {
    const progress = goalProgress(goal, [{ period: 'morning', weightKg }])
    assert.deepEqual([progress.percent, progress.remainingKg, progress.reached], [percent, remainingKg, reached])
  }
  const invalid = parseSettings({ schemaVersion: 1, planName: 'test', weightGoal: { ...loss, basis: 'night' } })
  assert.equal(invalid.value.weightGoal, undefined)
  assert.deepEqual(invalid.warnings, [{ code: 'invalid-goal' }])
})

/* -------------------------------------------------------------- checkins */

test('legacy check-in objects migrate without losing valid dates', () => {
  const parsed = parseCheckins([
    { date: '2026-12-08', createdAt: '2026-12-08T12:00:00Z' },
    '2026-12-10',
    { date: '2026-12-09' },
    { date: '2026-12-08' },
    { date: '2026-02-30' },
    { nope: true },
  ])
  assert.equal(parsed.migrated, true)
  assert.deepEqual(parsed.value, {
    schemaVersion: 1,
    records: ['2026-12-08', '2026-12-09', '2026-12-10'],
  })
  assert.deepEqual(
    parsed.warnings.map((warning) => warning.code),
    ['legacy-migrated', 'dropped-checkins'],
  )
  assert.equal(parsed.warnings[1].count, 2)
})

test('current check-in store de-duplicates and refuses a newer schema', () => {
  const parsed = parseCheckins({
    schemaVersion: 1,
    records: ['2026-12-10', '2026-12-08', '2026-12-08', '2026-12-11'],
  })
  assert.equal(parsed.migrated, false)
  assert.deepEqual(parsed.value.records, ['2026-12-08', '2026-12-10', '2026-12-11'])
  assert.throws(
    () => parseCheckins({ schemaVersion: 3, records: [] }),
    (error) => error instanceof DataIssue && error.code === 'unsupported',
  )
})

test('check-in mutations are idempotent and reversible', () => {
  const first = addCheckin([], '2026-12-10')
  assert.equal(first.changed, true)
  assert.deepEqual(first.records, ['2026-12-10'])
  assert.equal(addCheckin(first.records, '2026-12-10').changed, false)

  const second = addCheckin(first.records, '2026-12-08')
  assert.deepEqual(second.records, ['2026-12-08', '2026-12-10'])
  assert.deepEqual(removeCheckin(second.records, '2026-12-10').records, ['2026-12-08'])
  assert.equal(removeCheckin(second.records, '2026-12-11').changed, false)
  assert.equal(addCheckin([], '2026-02-30').changed, false)
})

/* --------------------------------------------------------------- weights */

test('weight store ignores invalid rows and keeps the newest duplicate', () => {
  const parsed = parseWeights({
    schemaVersion: 1,
    records: [
      { date: '2026-12-08', weightKg: 77.2, createdAt: '2026-12-08T01:00:00Z', updatedAt: '2026-12-08T01:00:00Z' },
      { date: '2026-12-10', weightKg: 77.4, createdAt: '2026-12-10T01:00:00Z', updatedAt: '2026-12-10T01:00:00Z' },
      { date: '2026-12-10', weightKg: 77.6, createdAt: '2026-12-10T01:00:00Z', updatedAt: '2026-12-10T02:00:00Z' },
      { date: '2026-12-11', weightKg: 77.25, createdAt: '2026-12-11T01:00:00Z', updatedAt: '2026-12-11T01:00:00Z' },
      { date: '2026-02-30', weightKg: 77.6, createdAt: '2026-02-30T01:00:00Z', updatedAt: '2026-02-30T01:00:00Z' },
      { date: '2026-12-12', weightKg: 77.6 },
    ],
  })
  assert.deepEqual(parsed.value.records.map((record) => [record.date, record.weightKg]), [
    ['2026-12-08', 77.2],
    ['2026-12-10', 77.6],
  ])
  assert.deepEqual(
    parsed.warnings.map((warning) => [warning.code, warning.count]),
    [
      ['dropped-weights', 3],
      ['duplicate-weights', 1],
    ],
  )
})

test('legacy saves update the evening weight and refresh the timestamp', () => {
  const first = upsertWeight([], { date: '2026-12-10', weightKg: 77.2, now: '2026-12-10T12:00:00.000Z' })
  assert.equal(first.changed, true)
  assert.equal(first.records.length, 1)
  assert.equal(first.records[0].period, 'evening')
  assert.equal(first.records[0].createdAt, '2026-12-10T12:00:00.000Z')

  const second = upsertWeight(first.records, {
    date: '2026-12-10',
    weightKg: 77.4,
    now: '2026-12-10T13:00:00.000Z',
  })
  assert.equal(second.records.length, 1)
  assert.equal(second.records[0].weightKg, 77.4)
  assert.equal(second.records[0].createdAt, '2026-12-10T12:00:00.000Z')
  assert.equal(second.records[0].updatedAt, '2026-12-10T13:00:00.000Z')

  assert.equal(upsertWeight([], { date: '2026-12-10', weightKg: 77.25, now: 'x' }).changed, false)
  assert.deepEqual(deleteWeight(second.records, '2026-12-10').records, [])
})

/* ------------------------------------------------------- disk behaviour */

test('legacy weights become evenings; period-specific edits, conflicts and deletes survive reload', async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'dsh-diet-period-'))
  try {
    const date = '2020-05-01'
    const stamp = '2020-05-01T01:00:00Z'
    const legacy = { date, weightKg: 71, createdAt: stamp, updatedAt: stamp }
    const file = path.join(directory, 'weights.json')
    const original = JSON.stringify({ schemaVersion: 1, records: [legacy] })
    await writeFile(file, original)
    const handle = createFetchHandler(new DietStore(directory))
    const call = (payload) => handle(new Request('http://diet.local/api/diet', {
      method: 'POST', body: JSON.stringify({ date, ...payload }),
    }))
    const morning = { action: 'saveWeight', period: 'morning', weightKg: 70.1 }
    const added = await (await call({ ...morning, expectedUpdatedAt: null, expectedWeightKg: null })).json()
    const [am, pm] = added.weights
    assert.equal(am.period, 'morning')
    assert.deepEqual(pm, { ...legacy, period: 'evening' })
    assert.equal(await readFile(`${file}.bak`, 'utf8'), original)
    const edit = { ...morning, weightKg: 70.2, expectedUpdatedAt: am.updatedAt, expectedWeightKg: am.weightKg }
    await call({ action: 'saveWeight', period: 'evening', weightKg: 71.5 })
    assert.equal((await call(edit)).status, 200)
    assert.equal((await call(edit)).status, 409)
    assert.equal((await call({ ...edit, action: 'deleteWeight' })).status, 409)
    for (const period of [null, 'noon', '']) {
      for (const action of ['saveWeight', 'deleteWeight']) {
        assert.equal((await call({ action, period, weightKg: 80 })).status, 400)
      }
    }
    const snapshot = await new DietStore(directory).snapshot()
    assert.deepEqual(snapshot.values.weights.records.map(r => [r.period, r.weightKg, r.createdAt]), [
      ['morning', 70.2, am.createdAt], ['evening', 71.5, stamp],
    ])
    const deleted = await (await call({ action: 'deleteWeight' })).json()
    assert.deepEqual(deleted.weights, [snapshot.values.weights.records[0]])
    assert.deepEqual((await (await call({ action: 'deleteWeight', period: 'morning' })).json()).weights, [])
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})

test('the disk store creates defaults, serializes writes, and recovers from its backup', async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'dsh-diet-store-'))
  try {
    const store = new DietStore(directory)

    const initial = await store.snapshot()
    assert.deepEqual(initial.values.checkins.records, [])
    assert.deepEqual(initial.values.weights.records, [])
    assert.deepEqual(initial.values.settings, { schemaVersion: 1, planName: '健康打卡' })
    assert.deepEqual((await readdir(directory)).sort(), ['checkins.json', 'settings.json', 'weights.json'])

    const checked = await store.mutate('checkins', (records) => addCheckin(records, '2026-12-08'))
    assert.equal(checked.changed, true)
    assert.deepEqual(checked.values.checkins.records, ['2026-12-08'])
    // The first check-in write copied the previous empty store into the backup.
    assert.ok((await readFile(path.join(directory, 'checkins.json.bak'), 'utf8')).includes('"records"'))

    await store.mutate('checkins', (records) => addCheckin(records, '2026-12-09'))
    await writeFile(path.join(directory, 'checkins.json'), '{ this is not json', 'utf8')
    const recovered = await store.snapshot()
    // The backup is the previous valid write, so recovery loses at most the
    // most recent write rather than clearing the history.
    assert.deepEqual(recovered.values.checkins.records, ['2026-12-08'])
    assert.ok(recovered.warnings.some((warning) => warning.code === 'recovered'))

    const names = await readdir(directory)
    assert.ok(
      names.some((name) => name.startsWith('checkins.json.corrupt-')),
      'the damaged original is preserved',
    )
    assert.ok(
      (await readFile(path.join(directory, 'checkins.json'), 'utf8')).includes('2026-12-08'),
      'the recovered store is written back',
    )
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})

test('a damaged file without a backup is blocked, never cleared', async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'dsh-diet-blocked-'))
  try {
    const store = new DietStore(directory)
    await store.snapshot()
    await writeFile(path.join(directory, 'settings.json'), '{ broken', 'utf8')
    await assert.rejects(
      () => store.snapshot(),
      (error) => error.code === 'corrupt' && error.file.endsWith('settings.json'),
    )
    // The original file is still there with its damaged bytes.
    assert.equal(await readFile(path.join(directory, 'settings.json'), 'utf8'), '{ broken')
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})

test('a newer schema blocks writes instead of downgrading', async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'dsh-diet-newer-'))
  try {
    const store = new DietStore(directory)
    await store.snapshot()
    await writeFile(
      path.join(directory, 'weights.json'),
      JSON.stringify({ schemaVersion: 2, records: [] }),
      'utf8',
    )
    await assert.rejects(
      () => store.mutate('weights', (records) => records),
      (error) => error.code === 'unsupported',
    )
    assert.equal(
      JSON.parse(await readFile(path.join(directory, 'weights.json'), 'utf8')).schemaVersion,
      2,
      'the newer file is untouched',
    )
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})

/* ------------------------------------------------------------ HTTP route */

test('apply registers one authenticated route over the connection fetch service', () => {
  const routes = []
  const ctx = {
    effect: (factory) => factory(),
    connection: {
      fetch: {
        register: (route) => {
          routes.push(route)
          return () => {}
        },
      },
    },
  }
  apply(ctx)
  assert.equal(routes.length, 1)
  assert.equal(routes[0].path, '/api/diet')
  assert.deepEqual(routes[0].methods, ['GET', 'POST'])
  assert.equal(routes[0].requestBody, 'buffered')
  assert.equal(typeof routes[0].fetch, 'function')
})

test('concurrent historical entries persist across a fresh store instance', async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'dsh-diet-history-'))
  try {
    const handle = createFetchHandler(new DietStore(directory))
    const date = addDays(todayKey(), -5)
    const call = async (payload) => {
      const response = await handle(new Request('http://diet.local/api/diet', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      }))
      assert.equal(response.status, 200)
      return response.json()
    }
    const results = await Promise.all([
      call({ action: 'backfillCheckin', date }),
      call({ action: 'backfillCheckin', date }),
      call({ action: 'saveWeight', date, weightKg: 81.2 }),
    ])
    assert.equal(results.filter((result) => result.action === 'backfillCheckin' && result.changed).length, 1)
    const reopened = await new DietStore(directory).snapshot()
    assert.deepEqual(reopened.values.checkins.records, [date])
    assert.equal(reopened.values.weights.records.length, 1)
    assert.equal(reopened.values.weights.records[0].date, date)
    assert.equal(reopened.values.weights.records[0].weightKg, 81.2)
    assert.match(reopened.values.weights.records[0].createdAt, /^\d{4}-\d{2}-\d{2}T.*Z$/)
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})

test('weight goals preserve legacy data, reject stale edits and follow weight changes', async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'dsh-diet-goal-'))
  try {
    const settingsPath = path.join(directory, 'settings.json')
    const weightsPath = path.join(directory, 'weights.json')
    const local = { schemaVersion: 1, planName: 'My plan', privateField: { key: 'local' } }
    const date = '2020-05-01'
    const stamp = '2020-05-01T01:00:00Z'
    const row = { date, weightKg: 75.5, createdAt: stamp, updatedAt: stamp }
    const weights = JSON.stringify({ schemaVersion: 1, records: [row] })
    await writeFile(settingsPath, JSON.stringify(local))
    await writeFile(weightsPath, weights)
    const handle = createFetchHandler(new DietStore(directory))
    const call = (payload) => handle(new Request('http://diet.local/api/diet', {
      method: payload ? 'POST' : 'GET', body: JSON.stringify(payload),
    }))
    const set = (weightGoal, expectedGoal) => call({ action: 'setWeightGoal', weightGoal, expectedGoal })
    const loss = { startKg: 80, targetKg: 70, basis: 'evening' }
    const morning = { ...loss, basis: 'morning' }
    const initial = await (await call()).json()
    assert.deepEqual(initial.settings, { schemaVersion: 1, planName: 'My plan' })
    assert.equal(initial.goalProgress, null)
    for (const bad of [undefined, [], {}, false, { ...loss, basis: 'noon' }, { ...loss, startKg: 0 },
      { ...loss, targetKg: 80 }, { ...loss, startKg: '80' }, { ...loss, targetKg: 71.22 }]) {
      const response = await set(bad, null)
      assert.equal(response.status, 400)
      assert.equal((await response.json()).code, 'invalid-goal')
      assert.equal((await set(loss, bad)).status, 400)
    }
    const [first, second] = await Promise.all([set(loss, null), set(loss, null)])
    assert.deepEqual([first.status, second.status].sort(), [200, 409])
    const created = await (first.ok ? first : second).json()
    assert.deepEqual(created.settings, { schemaVersion: 1, planName: 'My plan', weightGoal: loss })
    assert.deepEqual(created.goalProgress.current, { ...row, period: 'evening' })
    assert.equal(created.goalProgress.percent, 45)
    assert.deepEqual(JSON.parse(await readFile(settingsPath, 'utf8')), { ...local, weightGoal: loss })
    assert.equal(await readFile(`${settingsPath}.bak`, 'utf8'), JSON.stringify(local))
    assert.equal(await readFile(weightsPath, 'utf8'), weights)
    assert.deepEqual((await new DietStore(directory).snapshot()).values.settings.weightGoal, loss)
    assert.equal((await (await set(loss, loss)).json()).changed, false)
    const changed = await (await set(morning, loss)).json()
    assert.equal(changed.goalProgress.percent, null)
    const stale = await set(null, loss)
    assert.equal(stale.status, 409)
    assert.equal((await stale.json()).code, 'conflict')
    const save = { action: 'saveWeight', period: 'morning', date, weightKg: 69.9 }
    assert.equal((await (await call(save)).json()).goalProgress.reached, true)
    assert.equal((await (await call({ ...save, weightKg: 74 })).json()).goalProgress.percent, 60)
    const deleted = await (await call({ action: 'deleteWeight', date, period: 'morning' })).json()
    assert.equal(deleted.goalProgress.current, null)
    assert.deepEqual(deleted.settings.weightGoal, morning)
    const removed = await (await set(null, morning)).json()
    assert.equal(removed.goalProgress, null)
    assert.deepEqual(removed.weights, initial.weights)
    assert.deepEqual(JSON.parse(await readFile(settingsPath, 'utf8')), local)
    assert.deepEqual(JSON.parse(await readFile(`${settingsPath}.bak`, 'utf8')).weightGoal, morning)
    const newer = JSON.stringify({ ...local, schemaVersion: 2 })
    await writeFile(settingsPath, newer)
    assert.equal((await (await set(loss, null)).json()).code, 'unsupported')
    assert.equal(await readFile(settingsPath, 'utf8'), newer)
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})

test('the /api/diet route serves state and validates every mutation', async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'dsh-diet-route-'))
  try {
    const handle = createFetchHandler(new DietStore(directory))
    const call = (payload) =>
      handle(
        new Request('http://diet.local/api/diet', {
          method: payload === undefined ? 'GET' : 'POST',
          headers: { 'content-type': 'application/json' },
          body: payload === undefined ? undefined : JSON.stringify(payload),
        }),
      )

    let response = await call()
    assert.equal(response.status, 200)
    let body = await response.json()
    assert.equal(body.ok, true)
    assert.equal(body.today, todayKey())
    assert.equal(body.supportsWeightPeriods, true)
    assert.deepEqual(body.checkins, [])
    assert.deepEqual(body.weights, [])
    assert.deepEqual(body.warnings, [])

    response = await call({ action: 'checkin' })
    body = await response.json()
    assert.equal(body.changed, true)
    assert.deepEqual(body.checkins, [body.today])
    const today = body.today

    // A repeated click stays idempotent.
    response = await call({ action: 'checkin' })
    body = await response.json()
    assert.equal(body.changed, false)
    assert.deepEqual(body.checkins, [body.today])

    response = await call({ action: 'undoCheckin' })
    body = await response.json()
    assert.equal(body.changed, true)
    assert.deepEqual(body.checkins, [])

    const yesterday = addDays(today, -1)
    const future = addDays(today, 1)
    response = await call({ action: 'backfillCheckin', date: yesterday })
    body = await response.json()
    assert.equal(body.changed, true)
    assert.deepEqual(body.checkins, [yesterday])
    response = await call({ action: 'backfillCheckin', date: yesterday })
    body = await response.json()
    assert.equal(body.changed, false, 'backfilling the same day is idempotent')
    assert.deepEqual(body.checkins, [yesterday])
    for (const date of [undefined, today, '2026-02-30', 20260101]) {
      response = await call({ action: 'backfillCheckin', date })
      assert.equal(response.status, 400, String(date))
      assert.equal((await response.json()).code, 'invalid-date')
    }
    response = await call({ action: 'backfillCheckin', date: future })
    assert.equal(response.status, 400)
    assert.equal((await response.json()).code, 'future-date')
    assert.deepEqual((await (await call()).json()).checkins, [yesterday])

    response = await call({ action: 'saveWeight', weightKg: 77.2 })
    body = await response.json()
    assert.equal(body.weights.length, 1)
    assert.equal(body.weights[0].weightKg, 77.2)
    const firstCreatedAt = body.weights[0].createdAt

    response = await call({ action: 'saveWeight', weightKg: 77.4 })
    body = await response.json()
    assert.equal(body.weights.length, 1, 'one record per date and period')
    assert.equal(body.weights[0].weightKg, 77.4)
    assert.equal(body.weights[0].createdAt, firstCreatedAt, 'createdAt survives an overwrite')

    response = await call({ action: 'saveWeight', date: yesterday, weightKg: 78.1 })
    body = await response.json()
    assert.deepEqual(body.weights.map(({ date, weightKg }) => [date, weightKg]), [
      [yesterday, 78.1], [today, 77.4],
    ])
    const pastCreatedAt = body.weights[0].createdAt
    response = await call({ action: 'saveWeight', date: yesterday, weightKg: 78.3 })
    body = await response.json()
    assert.equal(body.weights.length, 2, 'correcting a past date overwrites its only record')
    assert.equal(body.weights[0].weightKg, 78.3)
    assert.equal(body.weights[0].createdAt, pastCreatedAt)
    assert.equal(body.checkins.length, 1, 'weight writes do not alter check-ins')

    const baseline = body.weights[0]
    response = await call({
      action: 'saveWeight', date: yesterday, weightKg: 78.5,
      expectedUpdatedAt: baseline.updatedAt, expectedWeightKg: baseline.weightKg,
    })
    assert.equal(response.status, 200)
    response = await call({
      action: 'saveWeight', date: yesterday, weightKg: 78.7,
      expectedUpdatedAt: baseline.updatedAt, expectedWeightKg: baseline.weightKg,
    })
    assert.equal(response.status, 409, 'a stale window must not overwrite the newer record')
    assert.equal((await response.json()).code, 'conflict')
    response = await call({
      action: 'saveWeight', date: yesterday, weightKg: 78.7,
      expectedUpdatedAt: null, expectedWeightKg: null,
    })
    assert.equal(response.status, 409, 'a newly created record must not be overwritten as an add')
    assert.equal((await (await call()).json()).weights[0].weightKg, 78.5)

    response = await call({ action: 'saveWeight', weightKg: 77.25 })
    assert.equal(response.status, 400)
    body = await response.json()
    assert.equal(body.code, 'invalid-weight')
    for (const date of ['', '2026-02-30', 0]) {
      response = await call({ action: 'saveWeight', date, weightKg: 80 })
      assert.equal(response.status, 400)
      assert.equal((await response.json()).code, 'invalid-date')
    }
    response = await call({ action: 'saveWeight', date: future, weightKg: 80 })
    assert.equal(response.status, 400)
    assert.equal((await response.json()).code, 'future-date')
    assert.equal((await (await call()).json()).weights.length, 2)

    response = await call({
      action: 'deleteWeight', date: yesterday,
      expectedUpdatedAt: baseline.updatedAt, expectedWeightKg: baseline.weightKg,
    })
    assert.equal(response.status, 409, 'a stale delete cannot remove a newer weight')
    assert.equal((await response.json()).code, 'conflict')

    response = await call({ action: 'deleteWeight', date: today })
    body = await response.json()
    assert.equal(body.changed, true)
    assert.deepEqual(body.weights.map((record) => record.date), [yesterday])
    assert.deepEqual(body.checkins, [yesterday], 'deleting a weight leaves check-ins intact')

    response = await call({ action: 'deleteWeight', date: yesterday })
    body = await response.json()
    assert.deepEqual(body.weights, [])
    assert.deepEqual(body.checkins, [yesterday])

    response = await call({ action: 'deleteWeight', date: '2026-02-30' })
    assert.equal(response.status, 400)

    response = await call({ action: 'doesNotExist' })
    assert.equal(response.status, 400)
    body = await response.json()
    assert.equal(body.code, 'bad-request')
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})
