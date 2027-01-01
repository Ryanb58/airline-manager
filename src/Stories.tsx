import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowRight, Check, ChevronRight, Compass, MapPinned, Repeat, Star, Users } from 'lucide-react'
import {
  cast,
  journey,
  completed,
  line,
  options,
  type Ticket,
  invite,
  goalTitle,
  goalHelp,
  chapters,
  encore,
  mastery,
  reprise,
  seals,
  book,
  cancelTrip,
} from './stories'
import { Portrait, Pin } from './StoryArt'
import { time, useUI, num } from './ui'
import { city } from './cities'
import { Airmail } from './Airmail'
import './stories.css'
export { Portrait }

function Contact({ index, chapter }: { index: number; chapter: number }) {
  const c = cast[index]
  return (
    <div className="stContact">
      <div className="stPhoto">
        <Portrait index={index} size={76} />
        <i>
          <Pin index={index} size={38} />
        </i>
      </div>
      <div>
        <small>
          {c.role} · {chapter + 1}/{c.chapters.length}
        </small>
        <h3>{c.name}</h3>
        <small>{c.item}</small>
      </div>
    </div>
  )
}

function Memory({ ticket: t, next, track }: { ticket: Ticket; next: () => void; track: () => void }) {
  const { s, go, change } = useUI(),
    n = s.story!.tickets.indexOf(t),
    again = encore(s, n),
    c = cast[t.index],
    part = c.chapters[t.chapter],
    final = t.chapter === c.chapters.length - 1
  return (
    <div className="stGroup">
      <div className="stGift">
        <div className="stPin">
          <Pin index={t.index} chapter={t.chapter} size={88} />
        </div>
        <div>
          <b>{part.gift}</b>
          <small>{t.path.join(' → ')}</small>
          {t.gold && (
            <span className="stGold">
              <Star size={13} fill="#ffc444" /> {goalTitle[part.goal]}
            </span>
          )}
          {t.encore && <small>Encore: {t.encore.join(' → ')}</small>}
        </div>
      </div>
      {!t.gold &&
        !s.story?.active &&
        (again ? (
          <button
            className="soft"
            onClick={() => {
              if (reprise(s, n, again.path)) {
                change('Encore booked')
                track()
              }
            }}
          >
            <Star size={16} fill="#ffbe30" /> Fly for gold · {again.path.join(' → ')}
          </button>
        ) : (
          <small>
            Gold encore: link {goalHelp[part.goal]} for {part.party} and visit this keepsake again.
          </small>
        ))}
      <div className="stMessage">
        <Contact index={t.index} chapter={t.chapter} />
        <p>“{line(s, t, part.note)}”</p>
      </div>
      {final && (
        <button className="soft" onClick={() => go('identity')}>
          <i style={{ background: c.bag, width: 24, height: 18, borderRadius: 8 }} />
          {c.paint} paint unlocked
          <ChevronRight size={16} />
        </button>
      )}
      <button className="btn" onClick={next}>
        {completed(s) === chapters ? 'All keepsakes' : 'Who’s next?'} <ArrowRight size={17} />
      </button>
      <Airmail ticket={t} />
      <details>
        <summary>{part.title} · Original request</summary>
        <p>“{line(s, t, part.ask)}”</p>
      </details>
    </div>
  )
}

function Track() {
  const { s, home, go, change } = useUI(),
    [cancel, confirm] = useState(false),
    j = journey(s)!
  const p = s.planes.find((p) => p.id === j.planeId),
    from = j.path[j.leg],
    to = j.path[j.leg + 1]
  const onSite = (j.aboard ? to : from) === 'SFO'
  return (
    <>
      <div className="stTrack">
        <strong aria-live="polite">
          {j.paused
            ? 'Service paused'
            : j.aboard
              ? `Flying to ${city[to].name}`
              : `${j.leg ? 'Changing planes' : 'Waiting'} at ${from}`}
        </strong>
        <small>
          {j.paused
            ? `Restore ${from}–${to} with enough ticket sales or rebook.`
            : `${p!.name} · ${time(j.aboard ? j.landing : j.takeoff)} to ${j.aboard ? 'landing' : 'takeoff'}`}
        </small>
      </div>
      <div className="stActions">
        {p && !j.paused && (
          <button className="btn" onClick={() => home(p)}>
            <MapPinned size={17} /> Follow plane
          </button>
        )}
        {onSite && !j.paused && (
          <button className="soft" onClick={() => go('terminal')}>
            See HQ
          </button>
        )}
        {j.paused && (
          <button
            className="soft"
            onClick={() => (p ? go('plane', { id: p.id }) : go('plan', { code: from, b: to }))}
          >
            {p ? 'Check fare' : 'Restore route'}
          </button>
        )}
      </div>
      <small>Travels automatically, even while you’re away.</small>
      {cancel ? (
        <>
          <p>Release this booking? You can restart the chapter at any time.</p>
          <div className="stActions">
            <button className="soft" onClick={() => confirm(false)}>
              Keep trip
            </button>
            <button
              className="soft"
              onClick={() => {
                cancelTrip(s)
                change('Ready to rebook')
              }}
            >
              Release trip
            </button>
          </div>
        </>
      ) : (
        <button className="plain" onClick={() => confirm(true)}>
          Change booking
        </button>
      )}
    </>
  )
}

function Request({ index }: { index: number }) {
  const { s, go, change } = useUI(),
    [selection, pick] = useState(0),
    j = journey(s),
    choices = j ? [j] : options(s, index),
    option = selection % choices.length,
    t = choices[option]
  if (!t) {
    const first = !completed(s),
      party = invite(s, index).part?.party
    return (
      <div className="stGroup">
        <Contact index={index} chapter={invite(s, index).chapter} />
        <p>
          {first
            ? 'Mira needs two passenger routes with a shared airport. Fly four times and link three cities to start her story.'
            : `Open a passenger route carrying at least ${party} per flight for ${cast[index].name}.`}
        </p>
        <button className="soft" onClick={() => go('plan')}>
          Plan a route
        </button>
      </div>
    )
  }
  const c = cast[t.index],
    part = c.chapters[t.chapter]
  return (
    <div className="stGroup">
      <div className="stMessage">
        <Contact index={t.index} chapter={t.chapter} />
        <p>
          {j?.reprise !== undefined ? `Gold encore · ${goalTitle[part.goal]}` : `“${line(s, t, part.ask)}”`}
        </p>
      </div>
      <div className="stPass">
        <div className="stPassTitle">
          <span>{part.title}</span>
          <b>
            <Users size={15} /> {part.party}
          </b>
        </div>
        {j && (
          <div className="stTrail" aria-hidden="true" style={{ marginInline: `${50 / t.path.length}%` }}>
            <span
              style={{
                left: `${(100 * (j.leg + (j.aboard ? -j.takeoff / (j.landing - j.takeoff) : 0))) / (t.path.length - 1)}%`,
              }}
            >
              <Pin index={j.index} size={29} />
            </span>
          </div>
        )}
        <div className="stRoute">
          {t.path.map((code, i) => (
            <div key={code} className={!j ? '' : j.leg === i ? 'stHere' : i < j.leg ? 'stDone' : 'stNext'}>
              <button onClick={() => go('airport', { code })}>
                <b>{code}</b>
                <small>{city[code].name}</small>
                {j && j.leg > i && (
                  <span>
                    <Check size={13} /> Done
                  </span>
                )}
              </button>
            </div>
          ))}
        </div>
        <div className="stWish">
          <Star size={17} fill={t.gold ? '#ffbe30' : 'none'} color={t.gold ? '#8c4a0a' : '#708299'} />
          <span>
            {t.gold ? 'Gold seal' : 'Wishes for'} · {goalHelp[part.goal]}
          </span>
          {!j && choices.length > 1 && (
            <button onClick={() => pick(option + 1)}>
              <Repeat size={15} /> Swap
            </button>
          )}
        </div>
      </div>
      {j ? (
        <Track />
      ) : (
        <>
          <button
            className="btn"
            onClick={() => {
              if (book(s, t)) change('Booked · ' + t.path.at(-1))
            }}
          >
            Book {part.party === 1 ? 'a seat' : part.party + ' seats'} <ArrowRight size={17} />
          </button>
          <small>Uses existing tickets · Free to rebook · No deadline</small>
        </>
      )}
    </div>
  )
}

export function Stories() {
  const { s, v, change } = useUI(),
    j = journey(s),
    tickets = s.story?.tickets ?? [],
    total = tickets.length,
    [memory, read] = useState<number | undefined>(s.story?.unread ? total - 1 : s.story?.stamp),
    [collection, browse] = useState(false),
    [selected, select] = useState(j?.index ?? v.id),
    ref = useRef<HTMLDivElement>(null),
    [seen, mark] = useState(total)
  const people = cast
    .map((c, i) => ({ ...invite(s, i), index: i, c }))
    .filter((o) => o.part)
    .sort((a, b) => a.part.flights - b.part.flights)
  const available = people.filter((o) => o.open).sort((a, b) => a.index - b.index),
    current = j?.index ?? available.find((o) => o.index === selected)?.index ?? available[0]?.index
  const saved = memory === undefined ? undefined : tickets[memory]
  useLayoutEffect(() => {
    if (!collection && !saved && s.story?.stamp !== undefined) read(s.story.stamp)
    if (total > seen) {
      mark(total)
      if (!collection && !saved) read(total - 1)
    }
  }, [total, seen, collection, saved, s.story?.stamp])
  useLayoutEffect(() => {
    ref.current?.closest('.scroll')?.scrollTo(0, 0)
  }, [current, collection, memory, !!j])
  function show(album: boolean) {
    if (s.story?.unread || s.story?.stamp !== undefined) {
      delete s.story.unread
      delete s.story.stamp
      change()
    }
    select(undefined)
    browse(album)
    read(undefined)
  }
  const others = available.filter((o) => o.index !== current),
    waiting = people.find((o) => !o.open),
    active = !!j || !total
  return (
    <div className="stJournal" ref={ref}>
      {!!total && (
        <div className="stTabs">
          <button aria-pressed={!collection && !saved} onClick={() => show(false)}>
            {j ? 'My trip' : available.length ? 'Requests · ' + available.length : 'Stories'}
          </button>
          <button aria-pressed={collection || !!saved} onClick={() => show(true)}>
            Keepsakes · {total}/{chapters}
          </button>
        </div>
      )}
      {saved ? (
        <Memory key={memory} ticket={saved} next={() => show(total === chapters)} track={() => show(false)} />
      ) : collection ? (
        <div className="stGroup">
          <small>Select a keepsake to read the note. Finish each story for a new paint.</small>
          <div className="stLater">
            <Star size={25} fill="#ffc444" />
            <div>
              <b>
                {seals(s)}/{chapters} gold seals · {mastery[0]}
              </b>
              <small>
                {seals(s) === chapters
                  ? 'Mastery paint unlocked!'
                  : 'Meet every travel wish for a bonus paint. Tap any unstamped pin to fly again.'}
              </small>
            </div>
          </div>
          {cast.map((c, index) => {
            const first = tickets.find((t) => t.index === index)
            if (!first) return null
            return (
              <div className="stRow" key={index}>
                <div className="stName">
                  <Portrait index={index} size={44} />
                  <b>{c.name}</b>
                </div>
                {c.chapters.map((part, chapter) => {
                  const n = tickets.findIndex((t) => t.index === index && t.chapter === chapter)
                  return n === -1 ? (
                    <span key={chapter}>{chapter + 1}</span>
                  ) : (
                    <button key={chapter} aria-label={part.gift} onClick={() => read(n)}>
                      <Pin index={index} chapter={chapter} size={44} />
                      {tickets[n].gold && <Star fill="#ffc444" size={14} />}
                    </button>
                  )
                })}
              </div>
            )
          })}
        </div>
      ) : (
        <>
          {(current !== undefined || !total) && <Request key={current} index={current ?? 0} />}
          {!active && !!others.length && (
            <div>
              <h3>Also at the gate</h3>
              {others.map(({ index, c, part, chapter }) => (
                <button key={index} className="menu" onClick={() => select(index)}>
                  <Portrait index={index} size={44} />
                  <span className="grow">
                    {c.name}
                    <small>
                      {part.title} · {chapter + 1}/3
                    </small>
                  </span>
                  <ChevronRight size={17} />
                </button>
              ))}
            </div>
          )}
          {!active && waiting && (
            <div className="stLater">
              <Portrait index={waiting.index} size={46} />
              <div>
                <b>
                  {waiting.c.name} {waiting.chapter ? 'returns' : 'arrives'} at {num(waiting.part.flights)}{' '}
                  flights
                </b>
                <small>
                  {waiting.part.title} · {num(s.flights)} flown
                </small>
              </div>
            </div>
          )}
          {!active && !waiting && !available.length && (
            <>
              <div className="stLater">
                <Compass />
                <b>Ten friends. Thirty stories. Every one on your planes.</b>
              </div>
              <button className="btn" onClick={() => show(true)}>
                Visit the collection
              </button>
            </>
          )}
        </>
      )}
    </div>
  )
}
