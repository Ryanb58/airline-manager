import { ArrowRight, BadgeCheck, BriefcaseBusiness, ChevronDown, Crown, Trophy } from 'lucide-react'
import { city } from './cities'
import { stats } from './engine'
import { claimGate, competition, desk, host, localMarket, prices, promote, unlocked, vip } from './stations'
import { income, money, num, time, useUI } from './ui'
import './station.css'

export function Station({ code }: { code: string }) {
  const { s, go, change } = useUI()
  if (!s.visited.includes(code) || !unlocked(s)) return null

  const { vips, bonus, level, gate, next } = desk(s, code)
  const guest = vip(s, code)
  const service = s.planes.some((p) => {
    if (p.a !== code && p.b !== code) return false
    const q = stats(s, p)
    return q.net > 0 && q.pax > 0
  })
  const cost = prices[level]
  const rivals = competition(s)

  return (
    <section className="station" key={code} aria-label={`${code} station`}>
      <div className="station-desk">
        <div className="row">
          <i className="tile">
            <Crown />
          </i>
          <div className="grow">
            <small>{code} · VIP lounge</small>
            <h3>
              {guest?.code === code
                ? `${guest.name} needs a seat`
                : vips
                  ? `${num(vips)} hosted · ${money(bonus)} in tips`
                  : 'Your first guest'}
            </h3>
          </div>
        </div>
        {guest?.code === code ? (
          <>
            <p>“{guest.line}”</p>
            <button
              className="btn"
              onClick={() => {
                if (host(s, code, true)) change(`VIP booked · ${income(guest.reward)}`, true)
              }}
            >
              Host VIP · {income(guest.reward)}
            </button>
            {guest.options.length > 1 && (
              <details>
                <summary>Host at a different airport</summary>
                <select
                  aria-label="VIP airport"
                  value={code}
                  onChange={(e) => go('airport', { code: e.target.value })}
                >
                  {guest.options.map((c) => (
                    <option key={c} value={c}>
                      {c} · {city[c].name}
                    </option>
                  ))}
                </select>
              </details>
            )}
          </>
        ) : (
          !level &&
          (guest ? (
            <button className="station-link row" onClick={() => go('airport', { code: guest.code })}>
              VIP available at {guest.code} <ArrowRight size={16} />
            </button>
          ) : service ? (
            <p>
              VIPs rotate between unstaffed airports every 15 min after hosting. Next guest in{' '}
              {time((s.guestAt ?? s.t) - s.t)}.
            </p>
          ) : (
            <p>Run a profitable passenger route here to welcome VIPs.</p>
          ))
        )}
      </div>
      {rivals && <Market code={code} />}
      {vips > 0 && (
        <div className="station-staff">
          <div className="row">
            <BriefcaseBusiness size={18} />
            <b>{code} station manager</b>
            {level > 0 && <span>Rank {level}</span>}
          </div>
          <p>
            {!level ? 'Your guest recommended a local manager. Hire once to host' : 'Your manager hosts'} one
            VIP every 45 min if passenger service is running, even offline.
            {level === 1 && ' Rank 2 doubles future tips.'}
            {level === 2 &&
              ` Tips are doubled. Rank 3 triples them${!gate && rivals ? ' and claims your gate automatically' : ''}.`}
            {level === 3 &&
              ` Tips are tripled${!gate && rivals ? ' and your gate is claimed automatically when you lead' : ''}.`}
          </p>
          {!!level &&
            (!service ? (
              <p>Resume profitable passenger service to restart hosting.</p>
            ) : (
              next && <p>Next local VIP in {time(next - s.t)}.</p>
            ))}
          {level < 3 && (
            <button
              className="soft"
              disabled={s.cash < cost}
              onClick={() => {
                if (promote(s, code)) change(`${code} manager · Rank ${level + 1}`, true)
              }}
            >
              {level ? `Promote to rank ${level + 1}` : 'Hire manager'} · {money(cost)}
            </button>
          )}
        </div>
      )}
    </section>
  )
}

function Market({ code }: { code: string }) {
  const { s, change } = useUI()
  const { names, scores, shares, gate, target } = localMarket(s, code)
  const leading = scores[0] >= target
  return (
    <div className="station-market">
      <details>
        <summary>
          <div className="row">
            {gate ? <BadgeCheck color="var(--green)" size={18} /> : <Trophy size={18} />}
            <b className="grow">
              {gate ? 'Extra gate secured' : leading ? 'You lead the market' : 'Race for an extra gate'}
            </b>
            <ChevronDown size={17} />
          </div>
          <div className="station-strip" aria-hidden="true">
            {shares.map((n, i) => (
              <i key={i} style={{ flex: n }} />
            ))}
          </div>
          <small>
            {shares[0]}% share · {num(scores[0])} pts{!gate && !leading && ` · ${num(target)} needed to lead`}{' '}
            · Local standings
          </small>
        </summary>
        {names.map((name, i) => (
          <div className="station-team row" key={i}>
            <i />
            <b className="grow">
              {name}
              {!i && ' (you)'}
            </b>
            <span>{num(scores[i])} pts</span>
            <strong>{shares[i]}%</strong>
          </div>
        ))}
        <p>Your points last forever. Rival scores change every 15 min.</p>
      </details>
      {!gate &&
        (leading ? (
          <button
            className="btn"
            onClick={() => {
              if (claimGate(s, code)) change(`${code} awarded you a permanent gate`, true)
            }}
          >
            Claim extra gate
          </button>
        ) : (
          <p>
            The airport has one more gate. Beat both rivals to keep it for good. Flights count for 1 point,
            VIPs for 5.
          </p>
        ))}
    </div>
  )
}
