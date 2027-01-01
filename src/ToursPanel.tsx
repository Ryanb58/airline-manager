import { useState } from 'react'
import { Check, ChevronRight, Stamp } from 'lucide-react'
import { Postcard } from './Postcard'
import { useUI, short } from './ui'
import { models, distance, blocked, licensed } from './engine'
import { tours, stamp, grades, progress } from './tours'
export function ToursPanel() {
  const { s, go, change } = useUI(),
    [index, setIndex] = useState(0),
    t = tours[index],
    { rank, legs, need, types, distinct, hubs, ready } = progress(s, index)
  return (
    <div className="stack">
      <div className="postmarks">
        {tours.map((tour, i) => (
          <button
            key={tour.name}
            className={i === index ? 'selected' : ''}
            aria-label={tour.name}
            onClick={() => setIndex(i)}
          >
            <Postcard index={i} />
            {(s.album?.[i] || 0) > 0 && <Check size={14} />}
          </button>
        ))}
      </div>
      <div className="postcard">
        <Postcard index={index} />
        <div>
          <h3>{t.name}</h3>
          <small>{rank ? grades[rank - 1] + ' collected' : 'Tour ' + (index + 1) + ' of 6'}</small>
        </div>
        {rank > 0 && <Stamp color={t.ink} size={31} />}
      </div>
      {rank > 0 && <p className="letter">{t.letter}</p>}
      {rank < 3 ? (
        <>
          <p>
            Keep these legs open together. Fly each{' '}
            {need === 1 ? 'once' : `${short(need)} times since assignment`} to earn{' '}
            {rank === 0 ? `the postcard and ${t.paint} paint.` : `a ${grades[rank].toLowerCase()}.`}
          </p>
          {rank > 0 && (
            <div className="hint">
              Eco kit on every leg · {types}/{distinct} different models
              {rank === 2 ? ` · ${hubs}/2 hubs` : ''}
            </div>
          )}
          <div>
            {legs.map(({ a, b, n, plane }) => {
              const from = s.visited.includes(a) ? a : b,
                to = from === a ? b : a,
                known = s.visited.includes(from),
                m = models.findIndex((_, i) => licensed(s, i) && !blocked(s, i, from, to)),
                done = n >= need && (!rank || plane?.kit)
              return (
                <button
                  className="menu"
                  key={a}
                  onClick={() =>
                    plane
                      ? go('plane', { id: plane.id })
                      : known
                        ? go('plan', { code: from, b: to, m: Math.max(0, m) })
                        : go('airport', { code: a })
                  }
                >
                  <span className="grow">
                    {a} – {b}
                    <small>
                      {distance(a, b)} km ·{' '}
                      {plane ? models[plane.m].name : known ? 'Plan service' : 'Reach ' + a + ' first'}
                    </small>
                  </span>
                  {done ? (
                    <Check color="#008061" />
                  ) : plane ? (
                    <b>{rank && !plane.kit ? 'Fit kit' : `${short(n)}/${short(need)}`}</b>
                  ) : (
                    <ChevronRight />
                  )}
                </button>
              )
            })}
          </div>
          <button
            className="btn"
            disabled={!ready}
            onClick={() => {
              if (stamp(s, index)) change(`${grades[rank]} collected!`, true)
            }}
          >
            {ready ? 'Collect ' + grades[rank] : 'Tour in progress'}
          </button>
        </>
      ) : (
        <div className="hint">Gold seal earned. All three challenges complete.</div>
      )}
      {rank > 0 && (
        <button className="soft" onClick={() => go('identity')}>
          Try your {t.paint} livery
        </button>
      )}
    </div>
  )
}
