import { useState } from 'react'
import { ChevronDown, ChevronRight, Globe2, LockKeyhole, Check, PlaneTakeoff } from 'lucide-react'
import { zones, reach, accessible } from './reach'
import { Bar, Segment, num, short, useUI } from './ui'
import './levels.css'

export function MileageButton() {
  const { s, go } = useUI(),
    level = reach(s),
    next = zones[level + 1],
    base = zones[level].miles
  return (
    <button
      className="glass mile-chip"
      onClick={() => go('reach')}
      aria-label={`World levels · ${num(s.miles)} miles`}
    >
      <Globe2 size={21} />
      <span>
        {short(s.miles)} mi
        <Bar n={next ? s.miles - base : 1} max={next ? next.miles - base : 1} />
      </span>
      <ChevronRight size={15} />
    </button>
  )
}
export function WorldLevels() {
  const { s, go } = useUI(),
    level = reach(s),
    current = zones[level],
    next = zones[level + 1]
  const [tab, choose] = useState(next ? 0 : 1)
  const [opened, set] = useState(-1)
  const list = tab === 0 ? zones.slice(level + 1) : zones.slice(0, level + 1).reverse()
  const open = zones.reduce((n, z) => n + z.airports.filter((c) => accessible(s, c.code)).length, 0)
  return (
    <div className="stack levels">
      <div className="mileage-sky">
        <div className="mile-earth" aria-hidden="true">
          <svg viewBox="0 0 160 160">
            <path
              d="M9 126Q18 44 124 31M32 44Q90 28 119 124"
              fill="none"
              stroke="white"
              strokeWidth="1.6"
              strokeDasharray="5 4"
            />
            <g stroke="#fff" strokeWidth="2" fill="#ffc95f">
              <circle cx="124" cy="31" r="5" />
              <circle cx="32" cy="44" r="5" />
              <circle cx="119" cy="124" r="5" />
            </g>
          </svg>
        </div>
        <span>WORLD LEVEL {level + 1}</span>
        <h2>
          <span title={num(s.miles)}>{s.miles >= 100000000 ? short(s.miles) : num(s.miles)}</span> <em>mi</em>
        </h2>
        <p>{open} airports unlocked</p>
        <div>
          <b>{next ? 'Next · ' + next.name : 'Global access'}</b>
          <Bar n={next ? s.miles - current.miles : 1} max={next ? next.miles - current.miles : 1} />
          <small>{next ? `${num(next.miles - s.miles)} mi to go` : 'Every market unlocked'}</small>
        </div>
      </div>
      <p>
        Every completed flight adds miles, even offline. Markets open automatically. You keep every mile.
        Aircraft range and runway limits still apply.
      </p>
      <button
        className="new-zone"
        onClick={() => {
          choose(1)
          set(level)
        }}
      >
        <PlaneTakeoff />
        <span className="grow">
          {current.name}
          <small>
            Level {level + 1} · Explore {current.airports.length} airports
          </small>
        </span>
        <ChevronRight size={18} />
      </button>
      <Segment
        items={['Upcoming', 'Unlocked · ' + (level + 1)]}
        active={tab}
        choose={(i) => {
          choose(i)
          set(-1)
        }}
      />
      <div>
        {list.map((z) => (
          <div className="zone" key={z.name}>
            <button aria-expanded={opened === z.index} onClick={() => set(opened === z.index ? -1 : z.index)}>
              <span className={'zone-level ' + (z.index <= level ? 'open' : '')}>{z.index + 1}</span>
              <span className="grow">
                {z.name}
                <small>{z.airports.length} airports</small>
              </span>
              {z.index > level ? (
                <small>
                  <LockKeyhole size={13} />
                  {short(z.miles)} mi
                </small>
              ) : (
                <Check size={17} className="green" />
              )}
              <ChevronDown size={16} />
            </button>
            {opened === z.index && (
              <div className="zone-cities">
                {z.airports.map((c) => (
                  <button key={c.code} onClick={() => go('airport', { code: c.code })}>
                    <b>{c.code}</b>
                    <span className="grow">
                      {c.name}
                      <small>{c.country}</small>
                    </span>
                    {s.visited.includes(c.code) ? (
                      <Check size={15} />
                    ) : !accessible(s, c.code) ? (
                      <LockKeyhole size={14} />
                    ) : null}
                    <ChevronRight size={16} />
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
        {!list.length && <p>All levels complete. Fill in your world passport with new routes.</p>}
      </div>
      <button className="soft" onClick={() => go('passport')}>
        World passport <ChevronRight />
      </button>
    </div>
  )
}
