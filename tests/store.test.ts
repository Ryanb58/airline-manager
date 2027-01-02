import { afterEach, describe, expect, it, vi } from 'vitest'
import { advance, buy, founderStart, fresh, offer, preset } from '../src/engine'
import { parseSave } from '../src/store'
import { previousStorageKey } from '../src/storageKeys'

describe('portable airline saves', () => {
  it('round-trips active flights, an idle plane and a contract without advancing time', () => {
    const s = preset(20)
    s.contract = offer(s, 'LAX')
    expect(buy(s, 0)).toBeDefined()
    advance(s, 3.25)
    expect(parseSave(JSON.stringify(s))).toEqual(s)
  })

  it('migrates v1 preferences, planes, contracts and ID allocation, preserving existing progress', () => {
    const s = fresh()
    advance(s, 321.5)
    s.sound = false
    s.planes[0].id = 8
    s.next = 9
    const removed = new Set(['next', 'kit', 'fare', 'auto', 'unlock', 'music', 'haptic', 'jobs', 'contract', 'color'])
    const old = JSON.stringify({ ...s, v: 1 }, (key, value) => removed.has(key) ? undefined : value)
    const migrated = parseSave(old)
    expect(migrated).toEqual(s)
    expect(parseSave(JSON.stringify(migrated))).toEqual(s)
  })

  it('rejects corrupt, unsupported and unsafe imports rather than filling in lost data', () => {
    const s = fresh(), p = s.planes[0]
    for (const patch of [
      { v: 3 }, { v: 1, cash: undefined }, { sound: undefined }, { t: 1e20 },
      { cash: -1 }, { next: 1 }, { visited: ['constructor', 'SFO', 'LAX'] },
      { hubs: { SFO: 8 } }, { contract: { code: 'LAX' } }, { planes: [] },
      { planes: [p, p] }, { planes: [{ ...p, m: 99 }] }, { planes: [{ ...p, sec: -5 }] },
      { planes: [{ ...p, fare: '1' }] }, { planes: [{ ...p, b: 'SFO' }] },
    ]) expect(() => parseSave(JSON.stringify({ ...s, ...patch }))).toThrow()
    expect(() => parseSave('{')).toThrow()
    expect(() => parseSave(JSON.stringify(s).replace(`"cash":${s.cash}`, '"cash":1e999'))).toThrow()
  })
})

describe('synchronous pagehide mirror without IndexedDB', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    vi.resetModules()
  })

  async function setup() {
    const data = new Map<string, string>()
    vi.stubGlobal('indexedDB', undefined)
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => data.set(key, value),
    })
    return { data, ...await import('../src/store') }
  }

  it('uses the latest snapshot even for same-ms writes and imports of older airlines', async () => {
    const { data, load, backup, save, recover } = await setup()
    vi.spyOn(Date, 'now').mockReturnValue(10000)
    const s = await load()
    save(s)
    await backup(s)
    s.wall = 1
    save(s)
    expect(data.size).toBe(3)
    s.cash = 100
    expect(await load()).toEqual({ ...founderStart(), name: s.name, wall: 1 })
    expect(await recover()).toEqual({ ...founderStart(), name: s.name })
  })

  it('carries pre-rename progress forward without overwriting the original or losing its backup', async () => {
    const { data, load, save, recover } = await setup()
    const original = fresh()
    const snapshot = JSON.stringify({ rev: 1, game: original })
    data.set(`${previousStorageKey}.a`, snapshot)
    data.set(`${previousStorageKey}.backup`, snapshot)
    expect(await load()).toEqual(original)
    save({ ...original, cash: 700 })
    expect(data.has('airline-manager.b')).toBe(true)
    expect(data.get(`${previousStorageKey}.a`)).toBe(snapshot)
    expect((await load()).cash).toBe(700)
    expect(await recover()).toEqual(original)
  })

  it('recovers a previous autosave, then the manual backup if both slots fail', async () => {
    const { data, load, backup, save } = await setup()
    const s = fresh()
    await backup(s)
    save({ ...s, cash: 100 })
    save({ ...s, cash: 200 })
    data.set('airline-manager.b', '{')
    expect((await load()).cash).toBe(100)
    data.set('airline-manager.a', 'null')
    expect(await load()).toEqual(s)
  })

  it('does not overwrite a future save on downgrade', async () => {
    const { data, load, save, storageStatus } = await setup()
    save({ ...fresh(), v: 3 })
    const before = [...data]
    save(await load())
    expect([...data]).toEqual(before)
    expect(storageStatus()).toMatch(/update/i)
  })

  it('warns and refuses replacement when no backup can be written', async () => {
    const { backup, storageStatus } = await setup()
    vi.stubGlobal('localStorage', undefined)
    await expect(backup(fresh())).rejects.toThrow()
    expect(storageStatus()).toMatch(/export/i)
  })
})
