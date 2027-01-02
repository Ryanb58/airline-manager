import { storageKey, previousStorageKey } from './storageKeys'
import { interval, prices } from './stations'
import { city } from './cities'
import { validateStory } from './stories'
import { validatePort } from './port'
import { validateWorld } from './festivals'
import { validatePatches } from './patches'
import { validateLinks } from './links'
import { validateParade } from './parade'
import { validateGround } from './ground'

import { legMiles } from './reach'
import {
  airlineYear,
  blocked,
  distance,
  fresh,
  founderStart,
  welcoming,
  limits,
  models,
  onDuty,
  stateTargets,
  stats,
  type Game,
} from './engine'

function check(ok: unknown): asserts ok {
  if (!ok) throw new Error('Invalid or incomplete Airline Manager save.')
}
const count = (n: number) => Number.isSafeInteger(n) && n >= 0
const label = (s: string) => typeof s === 'string' && s.length <= 128
const airport = (code: string) => typeof code === 'string' && Object.hasOwn(city, code)
class FutureSave extends Error {}

export function parseSave(text: string): Game {
  check(typeof text === 'string' && text.length <= 1_000_000)
  let s: Game
  try {
    s = JSON.parse(text)
  } catch {
    throw new Error('Not a JSON save file.')
  }
  if (s?.v > 2) throw new FutureSave('Update Airline Manager to open this newer save.')
  check(s && Array.isArray(s.planes) && s.planes.length && s.planes.length <= limits.at(-1)!)

  // v1 predates contracts, preferences and per-aircraft upgrades.
  if (s.v === 1) {
    const { auto, unlock, sound, music, haptic, contract, jobs, color } = fresh()
    const next = 1 + Math.max(...s.planes.map((p) => p?.id))
    s = { ...{ auto, unlock, sound, music, haptic, contract, jobs, color, next }, ...s, v: 2 }
    s.planes = s.planes.map((p) => ({ ...{ kit: false, fare: 1 as const }, ...p }))
  }
  check(s.v === 2 && !Object.hasOwn(s, '__proto__'))
  // Keep the v2 envelope (and pre-rename save slots). Edition 1 adds the
  // passenger ledger, airport, connections and finite story/event collections.
  // An absent module starts empty, never with retroactive passenger sales.
  if (s.edition === undefined) s.edition = 1
  if (s.edition > 1) throw new FutureSave('Update Airline Manager to open this newer save.')
  check(s.edition === 1)
  check(s.founder === undefined || typeof s.founder === 'boolean')
  check(s.guide === undefined || welcoming(s) || s.guide === 'first-route')
  check(
    s.notificationRead === undefined ||
      (typeof s.notificationRead === 'string' && s.notificationRead.length <= 80),
  )
  check(s.startView === undefined || s.startView === 'apron' || s.startView === 'map')
  if (s.album !== undefined)
    check(Array.isArray(s.album) && s.album.length === 6 && s.album.every((n) => count(n) && n <= 3))
  check(label(s.name) && typeof s.color === 'string' && /^#[0-9a-f]{6}$/i.test(s.color))
  check(Number.isFinite(s.wall) && s.wall >= 0 && s.wall <= 8.64e15)
  check(Number.isFinite(s.t) && s.t >= 0 && s.t < 1e12)
  if (s.trace !== undefined) {
    check(Array.isArray(s.trace) && s.trace.length > 0 && s.trace.length <= 160)
    let last = -1
    for (const p of s.trace) {
      check(
        p &&
          Number.isFinite(p.t) &&
          p.t > last &&
          p.t <= s.t &&
          [p.gross, p.profit, p.pax, p.flights].every(count) &&
          p.profit <= p.gross &&
          p.gross <= s.gross &&
          p.pax <= s.pax &&
          p.flights <= s.flights,
      )
      last = p.t
    }
  }
  check(s.cash <= 2e15 && s.next < 1e10)
  check([s.cash, s.flights, s.pax, s.tons, s.gross, s.cost, s.jobs, s.goal, s.next].every(count))
  if (s.stateAwards !== undefined) check(count(s.stateAwards) && s.stateAwards <= stateTargets.length)
  if (s.regulars !== undefined)
    check(
      Array.isArray(s.regulars) &&
        s.regulars.length === 16 &&
        s.regulars.every(count) &&
        s.regulars.reduce((x, y) => x + y, 0) <= s.flights,
    )
  check([s.auto, s.unlock, s.sound, s.music, s.haptic].every((x) => typeof x === 'boolean'))
  check(Array.isArray(s.visited) && s.visited.every(airport) && new Set(s.visited).size === s.visited.length)
  if (s.guestAt !== undefined || s.guestCount !== undefined)
    check(
      count(s.guestCount!) &&
        s.guestCount! > 0 &&
        Number.isFinite(s.guestAt) &&
        s.guestAt! >= 0 &&
        s.guestAt! <= s.t + 900,
    )
  if (s.desks !== undefined) {
    check(s.desks && typeof s.desks === 'object' && !Array.isArray(s.desks))
    for (const [code, d] of Object.entries(s.desks)) {
      check(
        s.visited.includes(code) &&
          d &&
          count(d.flights) &&
          d.flights <= s.flights &&
          count(d.vips) &&
          count(d.bonus) &&
          d.bonus <= s.gross &&
          typeof d.gate === 'boolean' &&
          count(d.level) &&
          d.level <= prices.length,
      )
      check(
        d.level
          ? d.vips > 0 && Number.isFinite(d.next) && d.next! > s.t && d.next! <= s.t + interval
          : d.next === undefined,
      )
    }
  }
  if (s.exchangeDay !== undefined) check(count(s.exchangeDay) && s.exchangeDay <= Math.floor(s.t / 86400))
  if (s.manager !== undefined)
    check(
      s.manager &&
        count(s.manager.years) &&
        s.manager.years > 0 &&
        Number.isFinite(s.manager.until) &&
        s.manager.until > 0 &&
        s.manager.until <= s.t + airlineYear,
    )
  if (s.dispatch !== undefined)
    check(
      s.manager &&
        s.dispatch &&
        count(s.dispatch.opened) &&
        count(s.dispatch.spent) &&
        label(s.dispatch.last) &&
        typeof s.dispatch.stopped === 'boolean',
    )
  if (s.order !== undefined) {
    check(s.order && onDuty(s))
    const { m, stops, reserve, a } = s.order
    check(
      count(m) &&
        m < models.length &&
        count(reserve) &&
        reserve <= 3 * models[m].price &&
        s.visited.includes(a) &&
        Array.isArray(stops) &&
        stops.length > 0 &&
        stops.length <= 5 &&
        new Set(stops).size === stops.length &&
        stops.every((b) => airport(b) && b !== a),
    )
  }
  check(s.hubs && typeof s.hubs === 'object' && !Array.isArray(s.hubs))
  for (const [code, level] of Object.entries(s.hubs))
    check(s.visited.includes(code) && count(level) && level >= 1 && level <= 5)
  const c = s.contract
  if (c !== null)
    check(
      c &&
        Object.keys(c).length === 4 &&
        airport(c.code) &&
        count(c.done) &&
        count(c.reward) &&
        count(c.target) &&
        c.target > 0 &&
        c.done <= c.target,
    )

  const ids = new Set<number>()
  check(validatePort(s) && validateWorld(s))
  const net = { use: {} as Record<string, number>, pairs: new Set<string>() }
  for (const p of s.planes) {
    check(p && !Object.hasOwn(p, '__proto__'))
    check(count(p.id) && p.id > 0 && p.id < s.next && !ids.has(p.id))
    ids.add(p.id)
    check(count(p.m) && p.m < models.length && label(p.name) && [0, 1, 2].includes(p.fare))
    if (p.paint !== undefined) check(typeof p.paint === 'string' && /^#[0-9a-f]{6}$/i.test(p.paint))
    check(typeof p.back === 'boolean' && typeof p.kit === 'boolean')
    check(count(p.paid) && count(p.flights) && Number.isSafeInteger(p.earned))
    check(p.start === undefined || (count(p.start) && p.start <= p.flights))
    if (p.a === '' && p.b === '' && p.sec === 0) continue
    check(s.visited.includes(p.b) && s.visited.includes(p.a) && !blocked(s, p.m, p.a, p.b, net))
    check(Number.isFinite(p.sec) && p.sec >= 0 && p.sec < stats(s, p).duration)
    net.pairs.add(p.a + p.b)
    net.pairs.add(p.b + p.a)
    for (const code of [p.a, p.b]) net.use[code] = (net.use[code] || 0) + 1
  }
  check(net.pairs.size > 0)
  // Older airlines only retained flight counts since each last reassignment.
  if (s.miles === undefined)
    s.miles = s.planes.reduce(
      (total, p) => total + (p.a ? (p.flights - (p.start ?? 0)) * legMiles(distance(p.a, p.b)) : 0),
      0,
    )
  check(count(s.miles))
  check(validateStory(s) && validatePatches(s) && validateLinks(s) && validateParade(s) && validateGround(s))
  // Even optional extension fields must round-trip within the import limit.
  check(JSON.stringify(s).length <= 1_000_000)
  return s
}

// Each slot is a complete, atomic snapshot. Alternate autosaves so a bad
// write to both mirrors still leaves a previous flight log to recover.
const slots = ['a', 'b', 'backup'].map((slot) => storageKey + '.' + slot)
const manual = slots[2]
let revision = 0
let nextSlot = 0
let localOK = true,
  dbOK = true,
  readOnly = false,
  notice = ''
export function storageStatus(): string {
  if (readOnly) return 'Newer save detected. Saving paused. Update Airline Manager to continue.'
  if (!localOK && !dbOK) return 'Progress may not be saved. Export your airline before leaving.'
  if (!localOK || !dbOK) return 'Only one save location is available. Export a copy for safety.'
  return notice
}

let connection: Promise<IDBDatabase> | undefined
function open() {
  return (connection ??= new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(storageKey, 1)
    req.onupgradeneeded = () => req.result.createObjectStore('saves')
    req.onerror = req.onblocked = () => reject(new Error('Database unavailable'))
    req.onsuccess = () => {
      const db = req.result
      db.onversionchange = () => {
        db.close()
        connection = undefined
      }
      db.onclose = () => {
        connection = undefined
      }
      resolve(db)
    }
  }).catch((err) => {
    connection = undefined
    throw err
  }))
}

async function database(keys: readonly string[], data?: string, source?: IDBDatabase) {
  const db = source ?? (await open())
  return new Promise<Map<string, string>>((resolve, reject) => {
    const tx = db.transaction('saves', data === undefined ? 'readonly' : 'readwrite')
    const store = tx.objectStore('saves')
    const values = new Map<string, string>()
    tx.oncomplete = () => resolve(values)
    tx.onabort = () => reject(tx.error)
    for (const key of keys) {
      if (data !== undefined) store.put(data, key)
      else {
        const req = store.get(key)
        req.onsuccess = () => {
          if (req.result !== undefined) values.set(key, req.result)
        }
      }
    }
  })
}

// Read pre-rename saves only when the requested slots are empty. Never create
// a legacy database on a new installation or write back to the old namespace.
async function previousCopies(keys: readonly string[]) {
  const names = new Map(keys.map((key) => [key.replace(storageKey, previousStorageKey), key]))
  const copies: [string, string][] = []
  try {
    for (const [old, key] of names) {
      const text = localStorage.getItem(old)
      if (text !== null) copies.push([key, text])
    }
  } catch {
    /* Storage may be disabled. */
  }
  try {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open(previousStorageKey)
      req.onupgradeneeded = () => req.transaction?.abort()
      req.onerror = () => reject(req.error)
      req.onsuccess = () => resolve(req.result)
    })
    try {
      for (const [old, text] of await database([...names.keys()], undefined, db)) {
        copies.push([names.get(old)!, text])
      }
    } finally {
      db.close()
    }
  } catch {
    /* No previous database. */
  }
  return copies
}

async function read(keys: readonly string[]) {
  const copies: [string, string][] = []
  try {
    for (const key of keys) {
      const text = localStorage.getItem(key)
      if (text !== null) copies.push([key, text])
    }
    localOK = true
  } catch {
    localOK = false
  }
  try {
    copies.push(...(await database(keys)))
    dbOK = true
  } catch {
    dbOK = false
  }

  if (!copies.length) copies.push(...(await previousCopies(keys)))

  let best: Game | undefined,
    newest = -1
  let fallback: Game | undefined,
    newestBackup = -1
  for (const [key, text] of copies) {
    try {
      const { rev, game } = JSON.parse(text)
      check(count(rev) && rev < 8.64e15)
      revision = Math.max(revision, rev)
      const parsed = parseSave(JSON.stringify(game))
      if (key === manual) {
        if (rev > newestBackup) {
          fallback = parsed
          newestBackup = rev
        }
      } else if (rev > newest) {
        best = parsed
        newest = rev
        nextSlot = key === slots[0] ? 1 : 0
      }
    } catch (err) {
      if (err instanceof FutureSave) readOnly = true
      else notice = 'A damaged save was skipped. Check your progress before exporting.'
    }
  }

  return best ?? fallback
}

export async function recover(): Promise<Game | undefined> {
  return read([manual])
}

export async function load(): Promise<Game> {
  notice = ''
  return (await read(slots)) ?? founderStart()
}

async function write(s: Game, isBackup: boolean) {
  if (readOnly) return false
  // Order by commit intent, never by the imported game's clock. Capture
  // mutable state and write the pagehide mirror before the first await.
  revision = Math.max(Date.now(), revision + 1)
  const key = isBackup ? manual : slots[nextSlot]
  if (!isBackup) nextSlot = 1 - nextSlot
  const text = JSON.stringify({ rev: revision, game: s })
  try {
    localStorage.setItem(key, text)
    localOK = true
  } catch {
    localOK = false
  }
  const mirrored = localOK
  try {
    await database([key], text)
    dbOK = true
  } catch {
    dbOK = false
  }
  return mirrored || dbOK
}

export function save(s: Game): void {
  void write(s, false)
}

export async function backup(s: Game): Promise<void> {
  if (!(await write(s, true))) throw new Error('Could not back up your airline. Save not replaced.')
}
