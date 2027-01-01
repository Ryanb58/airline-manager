import { useRef, useState } from 'react'
import { Check, ChevronLeft, ChevronRight, Grid2X2, Pin, PinOff, Sparkles } from 'lucide-react'
import { useUI, num, type View } from './ui'
import type { Game } from './engine'
import { Aircraft } from './Aircraft'
import { PatchArt } from './PatchArt'
import { chapters, collectPatch, patchHint, patchLog, pinPatch } from './patches'
import './patches.css'

// Preserve the selected page across a trip into the planner, not across new visits.
const bookmarks = new WeakMap<View, string>()

export function PinnedPatch({ s, size = 44 }: { s: Game; size?: number }) {
  const id = s.patches?.pin
  return id ? <PatchArt id={id} size={size} /> : null
}

export function Patches() {
  const { s, v, go, change } = useUI(),
    log = patchLog(s),
    ready = log.filter((p) => p.ready),
    count = s.patches?.earned.length ?? 0
  const [index, setIndex] = useState(() => {
      const chosen =
        log.find((p) => p.id === (bookmarks.get(v) ?? v.code)) ??
        ready[0] ??
        log.find((x) => !x.receipt) ??
        log.find((x) => x.id === s.patches?.pin)
      return chosen ? log.indexOf(chosen) : 0
    }),
    [gallery, setGallery] = useState(false),
    [newly, setNewly] = useState(false)
  const shell = useRef<HTMLDivElement>(null),
    touch = useRef<number | null>(null)
  const entry = log[index],
    { id, receipt } = entry,
    pinned = s.patches?.pin === id,
    equipped = s.color.toLowerCase() === entry.hex
  const hint = gallery || receipt || entry.ready ? null : patchHint(s, id)
  const select = (i: number) => {
    setIndex((i + log.length) % log.length)
    setGallery(false)
    setNewly(false)
    shell.current?.closest('.scroll')?.scrollTo(0, 0)
  }
  return (
    <div className="stitch" ref={shell}>
      <div className="stitch-nav">
        <button onClick={() => setGallery(!gallery)} className="stitch-back">
          {gallery ? <ChevronLeft size={17} /> : <Grid2X2 size={17} />}
          {gallery ? 'Inspect patch' : `Collection · ${count}/${log.length}`}
        </button>
        {ready.length === 1 && entry.ready && !gallery ? (
          <span className="stitch-ready">Ready to collect</span>
        ) : ready.length > 0 ? (
          <button
            className="stitch-ready"
            onClick={() => select(log.indexOf(ready.find((p) => p !== entry) ?? ready[0]))}
          >
            <Sparkles size={15} />
            {ready.length} ready
          </button>
        ) : (
          <span>{gallery ? `${count} collected` : chapters[Math.floor(index / 3)]}</span>
        )}
      </div>
      {gallery ? (
        <div className="stitch-book">
          {chapters.map((title, i) => (
            <section key={title}>
              <h3>{title}</h3>
              <div className="stitch-set">
                {log.slice(i * 3, i * 3 + 3).map((p, j) => (
                  <button
                    key={p.id}
                    onClick={() => select(i * 3 + j)}
                    className={p.receipt ? 'got' : p.ready ? 'ready' : ''}
                  >
                    <PatchArt id={p.id} size={96} />
                    <span>{p.name}</span>
                    <small>
                      {p.receipt ? (
                        s.patches?.pin === p.id ? (
                          <>
                            <Pin size={13} /> Pinned
                          </>
                        ) : (
                          <>
                            <Check size={13} /> Earned
                          </>
                        )
                      ) : p.ready ? (
                        'Collect'
                      ) : (
                        `${Math.floor((100 * p.meters.reduce((sum, m) => sum + Math.min(m.value / m.target, 1), 0)) / p.meters.length)}%`
                      )}
                    </small>
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <>
          <div
            className="stitch-felt"
            onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
            onTouchEnd={(e) => {
              const dx = e.changedTouches[0].clientX - (touch.current ?? 0)
              if (touch.current !== null && Math.abs(dx) > 58) select(index + (dx > 0 ? -1 : 1))
              touch.current = null
            }}
          >
            <div className="stitch-decor" aria-hidden="true" />
            <button aria-label="Previous patch" onClick={() => select(index - 1)}>
              <ChevronLeft />
            </button>
            <div className={'stitch-medal' + (newly ? ' stitched' : '')} key={id + newly}>
              <PatchArt id={id} size={172} />
              {pinned && (
                <span aria-label="Pinned">
                  <Pin size={17} fill="currentColor" />
                </span>
              )}
            </div>
            <button aria-label="Next patch" onClick={() => select(index + 1)}>
              <ChevronRight />
            </button>
            <span className="stitch-ticket">
              Nº {String(index + 1).padStart(2, '0')} / {log.length}
            </span>
          </div>
          <div className="stitch-copy" aria-live="polite">
            <h3>{entry.name}</h3>
            {receipt ? (
              <>
                <small>
                  Stitched on day {num(receipt.day)} · {num(receipt.flights)} airline flights
                </small>
                <p>“{entry.note}”</p>
              </>
            ) : (
              <p>{entry.task}</p>
            )}
          </div>
          {!receipt && (
            <>
              <div className="stitch-track">
                {entry.meters.map(({ label, value, target }) => (
                  <div key={label}>
                    <div>
                      <span>{label}</span>
                      {value >= target ? (
                        <Check size={16} aria-label="Complete" />
                      ) : (
                        <b>
                          {num(value)}/{num(target)}
                        </b>
                      )}
                    </div>
                    <progress value={Math.min(value, target)} max={target} aria-label={label} />
                  </div>
                ))}
              </div>
              {entry.trail && <small className="stitch-trail">{entry.trail}</small>}
            </>
          )}
          {entry.ready && (
            <button
              className="btn"
              onClick={() => {
                if (collectPatch(s, id)) {
                  setNewly(true)
                  change(s.patches?.pin === id ? 'First patch pinned!' : `${entry.name} collected!`, true)
                }
              }}
            >
              <Sparkles />
              Collect patch & paint
            </button>
          )}
          {hint && (
            <button
              className="menu stitch-hint"
              onClick={() => {
                bookmarks.set(v, id)
                go(hint.page, { m: hint.m, b: hint.b, id: hint.id, code: hint.code })
              }}
            >
              <span className="grow">
                {hint.title}
                <small>{hint.sub}</small>
              </span>
              <ChevronRight />
            </button>
          )}
          {receipt && (
            <button
              className={pinned ? 'soft' : 'btn'}
              onClick={() => {
                if (pinPatch(s, pinned ? undefined : id))
                  change(pinned ? 'Patch unpinned' : `${entry.name} pinned!`)
              }}
            >
              {pinned ? (
                <>
                  <PinOff />
                  Unpin patch
                </>
              ) : (
                <>
                  <Pin />
                  Pin to map
                </>
              )}
            </button>
          )}
          <div className="stitch-paint">
            <div>
              <Aircraft color={entry.hex} model={s.planes[0].m} />
            </div>
            <span>
              <small>{receipt ? 'Fleet paint' : 'Paint reward'}</small>
              {entry.paint}
            </span>
            {receipt && (
              <button
                className="soft"
                disabled={equipped}
                onClick={() => {
                  s.color = entry.hex
                  change(`${entry.paint} fleet paint applied`)
                }}
              >
                {equipped ? 'Applied' : 'Apply'}
              </button>
            )}
          </div>
          {receipt ? (
            <small className="stitch-foot">
              {receipt.inscription && <strong>{receipt.inscription}</strong>}
              {entry.task}
            </small>
          ) : (
            hint && (
              <small className="stitch-foot">
                {id === 'mail'
                  ? 'Transfers begin with a National license.'
                  : id === 'vegas'
                    ? 'Arrival totals stay with you even if you change routes.'
                    : id === 'ace'
                      ? 'The meter follows your most experienced active aircraft with an eco kit.'
                      : 'Routes count after their first flight. Keep them open until you collect.'}
              </small>
            )
          )}
        </>
      )}
    </div>
  )
}
