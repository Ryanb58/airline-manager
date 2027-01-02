import { useLayoutEffect, useMemo, useRef, useState, type ReactElement } from 'react'
import { ArrowRight, ChevronLeft, ChevronRight, List, LocateFixed, Minus, Plus, Route, X } from 'lucide-react'
import { cities, city } from './cities'
import {
  capacity,
  aircraftLabel,
  goal,
  hangar,
  models,
  network,
  price,
  size,
  type opportunities,
  type Plane,
  type quote,
} from './engine'
import { accessible, legMiles, reach, zone } from './reach'
import { income, money, num, useUI } from './ui'
import { Aircraft } from './Aircraft'
import { drawStops, type Stop } from './routePins'
import type { createWorld, RouteOverlay } from './world'
import './routeMap.css'

export type PlannerMode = 'from' | 'to' | 'review' | 'list' | 'search'
type Props = {
  world: ReturnType<typeof createWorld>
  title: string
  deep: boolean
  dismiss: () => void
  mode: PlannerMode
  setMode: (mode: PlannerMode) => void
  a: string
  b: string
  chooseA: (code: string) => void
  chooseB: (code: string) => void
  m: number
  plane?: Plane
  aircraft: ReactElement
  options: ReturnType<typeof opportunities>
  q?: ReturnType<typeof quote>
  error: string
}

export function RouteMap({
  world,
  title,
  deep,
  dismiss,
  mode,
  setMode,
  a,
  b,
  chooseA,
  chooseB,
  m,
  plane,
  aircraft,
  options,
  q,
  error,
}: Props) {
  const { s, v, back, notify } = useUI(),
    M = models[m],
    from = mode === 'from',
    review = mode === 'review',
    covered = !from && mode !== 'to'
  const bar = useRef<HTMLDivElement>(null),
    card = useRef<HTMLDivElement>(null),
    tools = useRef<HTMLDivElement>(null)
  const { stops, frame, origins } = useMemo(() => {
    const { use } = network(s)
    const origins = new Map(
      s.visited.map((code) => [
        code,
        size(s, code) < M.runway
          ? 'Runway too short'
          : (use[code] || 0) - Number(plane?.a === code || plane?.b === code) >= capacity(s, code)
            ? 'No gates'
            : '',
      ]),
    )
    const pins = new Map<string, Stop['kind']>([[a, 'origin']])
    if (from) {
      for (const [code, why] of origins) if (code !== a) pins.set(code, why ? 'closed' : 'available')
    } else {
      if (b) pins.set(b, 'destination')
      for (const route of options) if (route.b !== b) pins.set(route.b, 'available')
    }
    const frame = [...pins.keys()]
    // Include Nevada before the first turn so the same pin can unlock in
    // place while the player is planning the opening route.
    if (!from && reach(s) === 0 && options.length) frame.push('LAS', 'RNO')
    if (!from) {
      // Keep visited and nearby locked airports tappable for an explanation,
      // but don't move the camera across the globe just to show locked pins.
      for (const c of cities)
        if (!pins.has(c.code)) pins.set(c.code, accessible(s, c.code) ? 'closed' : 'locked')
    }
    const stops = Array.from(pins, ([code, kind]) => ({ code, kind }))
    return { stops, frame, origins }
  }, [s, options, a, b, from, plane, M])
  const current = useRef<RouteOverlay>(null)
  useLayoutEffect(() => {
    const bounds = () =>
      review
        ? {
            top: bar.current!.offsetTop,
            bottom: innerHeight - card.current!.getBoundingClientRect().top,
            right: 0,
          }
        : {
            top: bar.current!.getBoundingClientRect().bottom + 5,
            bottom: innerHeight - card.current!.getBoundingClientRect().top + 5,
            right: innerWidth - tools.current!.getBoundingClientRect().left + 5,
          }
    current.current = {
      frame: () => ({ codes: b && !from ? [a, b] : frame, ...bounds() }),
      draw: (...args) => {
        const { top, bottom } = bounds(),
          r = tools.current!.getBoundingClientRect()
        return drawStops(
          review ? stops.slice(0, 2) : stops,
          a,
          from ? '' : b,
          !!error,
          top,
          bottom,
          { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width / 2 + 4, h: r.height / 2 + 4 },
          ...args,
        )
      },
      tap: (code) => {
        if (covered) return
        if (from) {
          if (!origins.has(code)) return
          const why = origins.get(code)
          if (why) notify(`${code} · ${why}`)
          else chooseA(code)
        } else if (code === a) setMode('from')
        else chooseB(code)
      },
    }
  })
  // Keep the same camera through review and fare edits. An unrelated close
  // returns the player to exactly the area they were exploring beforehand.
  useLayoutEffect(() => {
    const release = world.plot({
      frame: () => current.current!.frame(),
      draw: (...args) => current.current!.draw(...args),
      tap: (code) => current.current!.tap(code),
    })
    const resize = new ResizeObserver(() => world.refresh())
    resize.observe(bar.current!)
    resize.observe(card.current!)
    return () => {
      resize.disconnect()
      release()
    }
  }, [world])
  useLayoutEffect(() => world.refresh(), [world, stops, error, covered])
  useLayoutEffect(() => world.frameDraft(true), [world, from, a, m])
  useLayoutEffect(() => {
    if (review) return world.previewDraft()
  }, [world, review])
  useLayoutEffect(() => {
    if (!from && b && !covered) world.revealDraft()
  }, [world, from, b, covered])
  useLayoutEffect(() => {
    if (!covered) bar.current?.focus({ preventScroll: true })
  }, [covered])
  const reason = error.startsWith('World level')
    ? `${zone[b].name} · ${num(zone[b].miles - s.miles)} more mi`
    : error
  const best = options.find((o) => o.net > 0)
  const issue = origins.get(a)
  const [exploring, setExploring] = useState(!!v.b || v.m !== undefined || s.goal !== 1)
  const cost = price(s, m)
  const recommend =
    !exploring &&
    !b &&
    mode === 'to' &&
    !plane &&
    !issue &&
    hangar(s) &&
    cost <= s.cash &&
    s.goal === 1 &&
    !goal(s).ready &&
    best
  const message = from
    ? 'Tap a departure airport'
    : issue
      ? `${a} · ${issue}`
      : !b && !options.length
        ? 'No matches · Change airport or plane'
        : b
          ? 'Tap another airport to compare'
          : 'Pick a blue airport or search in Airport list'
  return (
    <section className="route-map" inert={covered} aria-label="Plan on map" data-review={review || undefined}>
      <div ref={bar} tabIndex={-1} className="plot-head">
        <div className="plot-bar glass">
          {deep ? (
            <button className="round" aria-label="Back" onClick={back}>
              <ChevronLeft />
            </button>
          ) : (
            <Route className="plot-icon" />
          )}
          <div className="plot-title">
            <h2>{title}</h2>
            <span className="balance">Cash {money(s.cash)}</span>
          </div>
          <button className="plot-list" onClick={() => setMode('list')}>
            <List size={18} /> Airport list
          </button>
          <button aria-label="Close" className="round" onClick={dismiss}>
            <X />
          </button>
        </div>
        <div className="plot-instruction" aria-live="polite">
          {recommend ? 'Review the best return or tap another airport' : message}
        </div>
      </div>
      <div className="plot-tools glass" ref={tools}>
        <button aria-label="Zoom in" onClick={() => world.zoom(1.6)}>
          <Plus />
        </button>
        <button aria-label="Zoom out" onClick={() => world.zoom(1 / 1.6)}>
          <Minus />
        </button>
        <button aria-label="Fit route" onClick={() => world.frameDraft()}>
          <LocateFixed />
        </button>
      </div>
      <div ref={card} className="plot-card glass">
        {recommend ? (
          <div className="plot-recommend">
            <small>Best return · From {a}</small>
            <h2>
              {city[recommend.b].name} · {recommend.b}
            </h2>
            <strong className="green">{income(recommend.rate)}/min estimated</strong>
            <div className="row">
              <div className="art">
                <Aircraft model={m} color={s.color} />
              </div>
              <div>
                <b>
                  {aircraftLabel(m)} · {money(cost)}
                </b>
                <small>{money(s.cash - cost)} left after purchase</small>
              </div>
            </div>
            <div className="row equal">
              <button className="soft" onClick={() => setExploring(true)}>
                Explore map
              </button>
              <button
                className="btn"
                onClick={() => {
                  chooseB(recommend.b)
                  setMode('review')
                }}
              >
                Review route
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="plot-ends">
              <button
                aria-label={`From ${a} · ${city[a].name}`}
                aria-pressed={from}
                onClick={() => setMode('from')}
              >
                <span>From</span>
                <b>{a}</b>
                <small>{city[a].name}</small>
              </button>
              <ArrowRight size={19} />
              <button
                aria-label={b ? `To ${b} · ${city[b].name}` : 'To · Pick a destination'}
                aria-pressed={!from}
                onClick={() => setMode('to')}
              >
                <span>To</span>
                <b>{b || 'Pick airport'}</b>
                <small>{b ? city[b].name : 'On the map'}</small>
              </button>
            </div>
            <div className="plot-plane">
              <div className="art">
                <Aircraft model={m} color={plane?.paint ?? s.color} />
              </div>
              {covered ? <b>{aircraftLabel(m)}</b> : aircraft}
            </div>
            <div className="plot-action" aria-live="polite">
              {from ? (
                <button className="soft" onClick={() => setMode('to')}>
                  Keep {a}
                </button>
              ) : b && q ? (
                reason ? (
                  <button className="soft" onClick={() => chooseB('')}>
                    {reason}
                    <X size={16} />
                  </button>
                ) : (
                  <button className="btn" onClick={() => setMode('review')}>
                    <span>
                      {num(legMiles(q.km))} mi · {income(q.rate)}/min
                    </span>
                    <b>
                      Review <ChevronRight />
                    </b>
                  </button>
                )
              ) : issue ? (
                <button className="soft" onClick={() => setMode('from')}>
                  Change origin <ChevronRight />
                </button>
              ) : best ? (
                <button
                  className="soft"
                  onClick={() => {
                    chooseB(best.b)
                  }}
                >
                  <span>Best return · {best.b}</span>
                  <b>
                    {money(best.rate)}/min <ChevronRight />
                  </b>
                </button>
              ) : (
                <button className="soft" onClick={() => setMode('list')}>
                  Compare airports <ChevronRight />
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  )
}
