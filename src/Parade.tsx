import { memo, useState } from 'react'
import { ranks, tier } from './engine'
import { useUI, num, money, Bar } from './ui'
import { commission, ready, works } from './parade'
import './parade.css'

const ink = '#133254',
  gold = '#ffca47',
  cream = '#fff5ce'
function Star({ x, y, r = 1 }: { x: number; y: number; r?: number }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${r})`}
      d="M0-12 3-3 10 0 3 3 0 12-3 3-10 0-3-3Z"
      fill={gold}
    />
  )
}
function Freighter({ i }: { i: number }) {
  const c = works[i].color
  return (
    <g>
      <path fill={c} d="M72 55 42 16H14L29 54 14 90H43Z" />
      <path fill={gold} d="M28 53 18 25H44L54 40Z" />
      <path className="pr-sway" d="M39 56 5 45 13 56 5 67Z" fill={cream} />
      <rect x="94" y="69" width="61" height="34" rx="12" fill={gold} />
      <path d="M101 95h46" strokeWidth="6" strokeDasharray="3 6" />
      {i === 1 && <path d="M87 37Q93-18 141 26M85 79Q94 131 128 83" fill={gold} />}
      {i === 2 && (
        <path
          className="pr-sway"
          d="M135 35Q131 6 110 8M135 36Q141 3 158 8M135 31V7"
          stroke="#f4ffff"
          strokeWidth="5"
          fill="none"
        />
      )}
      {i === 3 && <path fill={gold} d="M92 35 87 8 108 19 117 3 130 19 151 8 144 33Z" />}
      <path fill={c} d="M30 54C30 32 102 18 140 21C224 25 226 88 140 88C92 88 30 76 30 54Z" />
      <path
        d="M34 57Q126 66 203 51C203 99 61 94 34 57"
        fill={i === 2 ? cream : ink}
        opacity={i === 2 ? 1 : 0.27}
        stroke="none"
      />
      <path d="M75 37Q121 21 162 31" stroke="#fff" opacity=".58" strokeWidth="5" fill="none" />
      {i === 0 ? (
        <g fill={cream}>
          <path d="M94 40H148V74H94Z" />
          <path d="M94 40 121 60 148 40" />
        </g>
      ) : i === 3 ? (
        <g>
          <Star x={122} y={52} r={1.55} />
          <path stroke={gold} d="M64 51H96M146 51H186M75 58H99M145 58H179" />
        </g>
      ) : (
        <g>
          <circle cx="171" cy="49" r="6" fill={ink} />
          <circle cx="173" cy="47" r="2" fill="white" stroke="none" />
          <path d="M202 60Q176 74 164 62" fill="none" />
          <path className="pr-sway" d="M128 53Q96 54 81 81Q123 87 135 59" fill={i === 1 ? gold : c} />
          <path d="M57 48Q50 53 57 60M70 45Q61 53 70 63M83 42Q74 53 83 66" stroke={cream} fill="none" />
        </g>
      )}
      {i === 3 && (
        <path
          d="M46 71 54 97 67 80 77 105 94 85M158 88 173 107 180 83 201 91 197 71"
          fill="none"
          stroke={gold}
          strokeWidth="5"
        />
      )}
    </g>
  )
}
function Balloons({ i }: { i: number }) {
  const c = works[i].color
  return (
    <>
      {[
        [40, 32, 0.62],
        [179, 13, 0.7],
        [106, 5, 1],
      ].map(([x, y, r], j) => (
        <g key={j} transform={`translate(${x} ${y}) scale(${r})`}>
          <g className="pr-sway" style={{ animationDelay: `-${j}s` }}>
            <path d="M-12 75-8 100H8L12 75" fill="none" />
            <rect x="-10" y="95" width="20" height="13" rx="4" fill={gold} />
            <path
              fill={j === 2 ? c : [gold, '#ff8656', '#4261be'][j]}
              d="M-11 82C-24 64-43 60-43 34C-43-10 43-10 43 34Q43 53 11 82Z"
            />
            <path d="M-8 82C-70-24 70-24 8 82Z" fill={i > 5 ? gold : cream} />
            <ellipse cy="39" rx="10" ry="38" fill={c} stroke="none" />
            {i === 4 ? (
              <path
                d="M-42 37Q-30 50-18 37Q0 51 18 37Q30 50 42 37L37 50Q24 60 16 50Q0 63-16 50Q-24 60-37 50Z"
                fill={gold}
              />
            ) : i === 5 ? (
              <g>
                <circle cy="38" r="19" fill="#ff9535" />
                <path d="M0 21Q-6 5-22 11Q-14 25 0 21Z" fill="#7aca59" />
              </g>
            ) : i === 6 ? (
              <g>
                <circle cy="38" r="22" fill={ink} />
                <path d="M0 20Q-16 46 17 40A17 17 0 1 1 0 20" fill={gold} />
              </g>
            ) : (
              <g>
                <path fill={ink} d="M-42 30Q0 44 42 30L39 46Q0 60-39 46Z" />
                <Star x={0} y={40} r={1.6} />
              </g>
            )}
            <path d="M-32 25Q-28 16-20 13" stroke="white" strokeWidth="5" opacity=".67" />
            <path d="M-12 80H12V86H-12Z" fill={gold} />
          </g>
        </g>
      ))}
    </>
  )
}
function Jets({ i }: { i: number }) {
  const count = [2, 3, 5, 7][i - 8]
  return (
    <g transform="rotate(-8 110 60)">
      {Array.from({ length: count }, (_, j) => {
        const d = j - (count - 1) / 2,
          y = 60 + (d * 90) / count,
          x = 150 - Math.abs(d) * (count === 2 ? 0 : 32) + (count === 2 ? 50 * d : 0)
        const c =
          i === 11
            ? ['#f33b53', '#ff8935', gold, '#38cd7a', '#24c3ec', '#5857d9', '#ba54e2'][j]
            : j % 2
              ? gold
              : works[i].color
        return (
          <g key={j}>
            <path
              d={`M${x} ${y} Q${x / 2} ${y + 8} 12 ${y - 4}`}
              stroke={c}
              strokeWidth="7"
              opacity=".79"
              fill="none"
            />
            <g transform={`translate(${x} ${y}) scale(${1.28 - count * 0.08})`}>
              <g className="pr-sway" style={{ animationDelay: `-${j * 0.4}s` }}>
                <path
                  fill={cream}
                  d="M-20 0-26-13H-19L-8-6 4-6-6-28H1L24-6Q55 0 24 6H22L0 28H-7L4 6H-8L-19 13H-26Z"
                />
                <path fill={c} stroke="none" d="M-20 0-24-10-6 0-24 10ZM-4-26H0L18-7H6ZM-4 26H0L18 7H6Z" />
                <ellipse cx="17" rx="9" ry="3" fill={ink} />
              </g>
            </g>
          </g>
        )
      })}
    </g>
  )
}
function Kite({ i }: { i: number }) {
  const c = works[i].color
  return (
    <g>
      <g className="pr-sway">
        {[gold, c, '#ff6854'].map((f, j) => (
          <path
            key={j}
            d={`M136 50C72 ${j * 16} 85 ${155 - j * 22} 12 ${74 - j * 16}`}
            fill="none"
            stroke={f}
            strokeWidth="7"
          />
        ))}
      </g>
      {i === 12 ? (
        <g>
          <path d="M157 7 204 49 157 109 110 49Z" fill={c} />
          <path d="M157 7V109L110 49H204Z" fill={gold} />
          <Star x={157} y={49} r={1.65} />
        </g>
      ) : i === 14 ? (
        <g fill={gold}>
          <path d="M204 58C183 20 156 40 91 6Q92 38 128 57Q97 76 92 114C169 76 187 101 204 58Z" />
          <path d="M199 58 111 23 154 58 111 96Z" fill={c} />
          <Star x={165} y={58} />
        </g>
      ) : (
        <g>
          {i === 15 && (
            <path fill={gold} d="M161 40 121 4 163 20 150 5 190 34M88 40 88 21 105 35 121 14 132 40" />
          )}
          <path d="M83 52 49 29 56 56 49 86 83 62C120 91 201 93 201 56C201 22 128 24 83 52Z" fill={c} />
          {[96, 109, 122, 135].map((x, j) => (
            <path
              key={x}
              d={`M${x} ${51 - j * 3}Q${x - 12} 58 ${x} ${65 + j * 3}`}
              stroke={gold}
              fill="none"
            />
          ))}
          <path d="M163 54Q127 90 175 70L145 104Q134 70 163 54" fill={gold} />
          <circle cx="175" cy="49" r="11" fill={cream} />
          <circle cx="178" cy="49" r="5" fill={ink} />
          <path d="M184 61Q191 68 200 58" fill="none" />
          {i === 15 && (
            <path d="M199 56Q220 47 208 82Q201 106 180 91" fill="none" stroke={gold} strokeWidth="5" />
          )}
        </g>
      )}
    </g>
  )
}
const Art = memo(function Art({ i }: { i: number }) {
  const Design = [Freighter, Balloons, Jets, Kite][Math.floor(i / 4)]
  return (
    <svg className="pr-art" viewBox="0 0 220 120" aria-hidden="true">
      <g stroke={ink} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round">
        <Design i={i} />
        <g className="pr-glint" stroke="white" strokeWidth="1">
          <Star x={57} y={10} r={0.65} />
          <Star x={205} y={90} r={0.7} />
          <Star x={22} y={101} r={0.5} />
        </g>
      </g>
    </svg>
  )
})

export function ParadeSky({ map = false }: { map?: boolean }) {
  const id = useUI().s.parade?.flying
  return id == null ? null : (
    <div className={'pr-sky' + (map ? ' pr-map' : '')} aria-hidden="true">
      <div key={id}>
        <Art i={id} />
      </div>
    </div>
  )
}

export function Parade() {
  const { s, change, go } = useUI(),
    flying = s.parade?.flying,
    owned = s.parade?.owned ?? []
  const [id, pick] = useState(
    () =>
      flying ??
      Math.max(
        0,
        works.findIndex((_, i) => ready(s, i)),
      ),
  )
  const [confirm, ask] = useState(false)
  const w = works[id],
    base = id - (id % 4),
    have = owned.includes(id),
    value = w.progress(s)
  const choose = (i: number) => {
    pick(i)
    ask(false)
  }
  const next = works.findIndex((_, i) => ready(s, i))
  return (
    <div className="pr-show">
      <div className="pr-row">
        <b>SFO · Aviation festival</b>
        {next >= 0 ? (
          <button onClick={() => choose(next)}>Find ready</button>
        ) : (
          <span>
            {owned.length} / {works.length} owned
          </span>
        )}
      </div>
      <div className="pr-poster">
        <div key={id}>
          <Art i={id} />
        </div>
        <b>
          {w.theme} · {(id % 4) + 1}/4
        </b>
      </div>
      <div className="pr-row">
        <h3>{w.name}</h3>
        <span>
          <i style={{ background: w.color }} />
          Paint included
        </span>
      </div>
      {have ? (
        <div className="pr-action">
          <button
            className={id === flying ? 'soft' : 'btn'}
            onClick={() => {
              if (!s.parade) return
              s.parade.flying = id === flying ? null : id
              change(id === flying ? 'Parade paused' : w.name + ' takes flight')
            }}
          >
            {id === flying ? 'Stop flying' : 'Fly display'}
          </button>
          {id === flying && (
            <button className="btn" onClick={() => go('terminal')}>
              Watch at SFO
            </button>
          )}
        </div>
      ) : (
        <>
          <small>
            {ranks[w.rank]} license {tier(s) >= w.rank ? '✓' : 'required'} · {num(value)} / {num(w.target)}{' '}
            {w.task}
          </small>
          <Bar n={value} max={w.target} />
          <div className="pr-action">
            {confirm && (
              <button className="soft" onClick={() => ask(false)}>
                Cancel
              </button>
            )}
            <button
              className="btn"
              disabled={!ready(s, id)}
              onClick={() => {
                if (!confirm) ask(true)
                else if (commission(s, id)) {
                  ask(false)
                  change(w.name + ' takes flight', true)
                }
              }}
            >
              {confirm ? 'Spend' : 'Commission'} {money(w.price)}
              {confirm ? '?' : ''}
            </button>
          </div>
        </>
      )}
      <div className="pr-row pr-tabs">
        {['Airships', 'Balloons', 'Jets', 'Kites'].map((name, j) => (
          <button key={j} aria-pressed={base === j * 4} onClick={() => choose(j * 4 + (id % 4))}>
            {name}
          </button>
        ))}
      </div>
      <div className="pr-tiles">
        {[0, 1, 2, 3].map((j) => {
          const i = base + j
          return (
            <button key={i} aria-label={works[i].name} aria-pressed={i === id} onClick={() => choose(i)}>
              <Art i={i} />
              {i === flying
                ? 'Flying'
                : owned.includes(i)
                  ? 'Owned'
                  : ready(s, i)
                    ? 'Ready'
                    : money(works[i].price)}
            </button>
          )
        })}
      </div>
      <small>
        Keep each display and its aircraft paint forever. Fly one over SFO and the map. Switch free, with no
        effect on profits.
      </small>
    </div>
  )
}
