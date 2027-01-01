import { memo, useId } from 'react'
import { editions, carriers } from './festivals'

// Eight screen-printed event seals. The outer sunrise and ink keyline unify a set;
// each foreground is drawn on a 100-unit die so it also works on a tiny stub.
const gold = '#ffcf58',
  cream = '#fff6cf',
  navy = '#13294c',
  sky = '#54dcf1',
  coral = '#ff5950'
const marks = [
  <g transform="rotate(28 50 50)">
    <path fill={gold} d="M50 11 60 37 90 37 66 55 74 83 50 66 25 82 34 55 10 37 40 37Z" />
    <path fill={cream} d="M43 42H57L55 80 50 90 45 80Z" />
    <path d="M54 54 52 78 48 78 48 54" fill="#f6388e" />
    <circle cx="50" cy="33" r="18" fill={sky} />
    <path d="M34 32H66M36 25H64M37 40H63" strokeWidth="3" stroke={navy} />
    <path d="M38 23Q45 12 56 18" fill="none" stroke="white" strokeWidth="3" />
  </g>,
  <g transform="rotate(33 50 50)">
    <path d="M42 55Q30 67 50 94 70 67 58 55" fill={gold} />
    <path d="M47 61 50 81 55 62" fill={cream} />
    <path d="M41 42Q22 48 26 76L48 59 72 76Q76 48 59 42" fill={coral} />
    <path d="M38 65Q28 30 50 9Q72 30 62 65Z" fill={cream} />
    <path d="M38 60H62L60 66H40ZM40 24Q42 17 50 9Q58 17 60 24Z" fill={coral} />
    <circle cx="50" cy="38" r="8" fill={sky} />
    <path d="M45 39 51 33" stroke="white" />
  </g>,
  <g>
    {Array.from({ length: 5 }, (_, i) => (
      <g key={i} transform={`rotate(${72 * i} 50 50)`}>
        <path d="M50 54Q23 32 36 19Q44 11 50 21Q56 11 64 19Q77 32 50 54Z" fill="#ffdbec" />
        <path fill="#ff9ac9" stroke="none" d="M50 53 39 27 50 36 61 27Z" />
      </g>
    ))}
    <circle cx="50" cy="50" r="12" fill={gold} />
    <circle cx="50" cy="50" r="5" fill={coral} />
  </g>,
  <g transform="rotate(-12 50 50)">
    <path d="M50 7V90M44 79V89M56 79V89" stroke={gold} />
    <path fill={coral} d="M34 24C8 25 8 66 34 69H66C92 66 92 25 66 24Z" />
    <ellipse cx="50" cy="46" rx="18" ry="24" fill={gold} />
    <path d="M31 16H69V24H31ZM31 69H69V77H31Z" fill={cream} />
    <path fill="white" d="M29 34H71V60H29Z" />
    <path d="M29 34 50 51 71 34" fill={cream} />
  </g>,
  <g>
    <path d="M36 27H16Q16 57 44 55M64 27H84Q84 57 56 55" stroke={gold} strokeWidth="6" fill="none" />
    <path d="M42 54H58V73H42Z" fill={gold} />
    <path d="M31 72H69L74 84H26Z" fill={navy} />
    <path d="M28 19H72Q74 62 50 62T28 19Z" fill={gold} />
    <path d="M36 24Q35 48 44 53" fill="none" stroke={cream} strokeWidth="4" />
    <path fill={cream} d="M51 27 55 35 64 36 57 42 59 50 51 46 43 50 45 42 38 36 47 35Z" />
  </g>,
  <g>
    <path d="M39 61 44 80H56L61 61" fill="none" />
    <path d="M41 75H59L57 86H43Z" fill={gold} />
    <path d="M41 67C2 31 29 11 50 11S98 31 59 67Z" fill={coral} />
    <path d="M47 67Q20 14 50 11Q80 14 53 67Z" fill={cream} />
    <path fill={gold} d="M23 30Q50 38 77 30L78 39Q50 48 22 39Z" />
  </g>,
  <g transform="rotate(-8 50 50)">
    <rect x="18" y="36" width="64" height="44" rx="5" fill={navy} />
    <path d="M18 36H82V47H18Z" fill="white" />
    <g transform="rotate(-17 18 36)">
      <path d="M18 26H82V36H18Z" fill="white" />
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={`M${24 + i * 15} 26h7l-6 10h-7Z`} fill={navy} />
      ))}
    </g>
    {[0, 1, 2, 3].map((i) => (
      <path key={i} d={`M${18 + i * 15} 36h7l6 11h-7Z`} fill={navy} />
    ))}
    <path d="M44 52V75L63 63Z" fill={gold} />
  </g>,
  <g>
    <circle cx="27" cy="26" r="6" fill={sky} />
    <circle cx="39" cy="16" r="3" fill="white" />
    <path d="M57 41Q80 24 85 34L79 49 86 68Q72 72 57 61Z" fill={gold} />
    <path d="M33 39 45 24 61 37M38 63Q45 84 55 65" fill={coral} />
    <path d="M13 52Q32 18 68 45V58Q32 84 13 52Z" fill={coral} />
    <path d="M33 35Q44 53 32 68L44 68Q54 50 45 34ZM54 38Q59 52 53 64L61 61Q66 51 61 41Z" fill={cream} />
    <circle cx="26" cy="49" r="3" fill="white" />
  </g>,
]
export const Seal = memo(function Seal({ kind }: { kind: number }) {
  const id = useId(),
    e = editions[kind]
  return (
    <svg aria-hidden="true" viewBox="0 0 108 108">
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor={e.color} />
          <stop offset="1" stopColor={navy} />
        </linearGradient>
      </defs>
      <circle cx="54" cy="56" r="51" fill={navy} />
      <circle cx="54" cy="53" r="49" fill={gold} stroke={cream} strokeWidth="4" />
      <circle cx="54" cy="53" r="43" fill={`url(#${id})`} stroke={navy} strokeWidth="2" />
      <g
        transform="translate(4 3)"
        stroke={navy}
        strokeWidth="2.4"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        {marks[kind]}
      </g>
      <path
        d="M15 19 18 27 26 30 18 32 15 40 13 32 5 30 13 27ZM89 65 92 72 99 75 92 78 89 85 86 78 79 75 86 72Z"
        fill="white"
      />
    </svg>
  )
})
export const Skyline = memo(function Skyline() {
  return (
    <svg className="fe-sky" viewBox="0 0 360 140" preserveAspectRatio="none" aria-hidden="true">
      <circle cx="275" cy="76" r="84" fill="white" opacity=".09" />
      <circle cx="275" cy="76" r="66" fill={cream} opacity=".15" />
      <path d="M0 121Q45 88 100 113L143 95 183 106 224 92 290 116 358 70V140H0Z" fill={navy} opacity=".42" />
      {Array.from({ length: 26 }, (_, i) => {
        const h = ((i * 17) % 31) + 10
        return (
          <g key={i} transform={`translate(${i * 14} ${140 - h})`}>
            <path fill={navy} d={`M0 0h12v${h}H0z`} />
            <path
              stroke={i % 2 ? gold : sky}
              strokeWidth="3"
              strokeDasharray="2 2"
              d={`M3 4v${h / 2}M8 7v${h / 2}`}
            />
          </g>
        )
      })}
      <g fill="white" className="fe-glints">
        {Array.from({ length: 12 }, (_, i) => (
          <path
            key={i}
            transform={`translate(${(i * 73) % 360} ${12 + ((i * 19) % 75)})`}
            d="M0-4L1-1 4 0 1 1 0 4 -1 1 -4 0 -1 -1Z"
          />
        ))}
      </g>
    </svg>
  )
})
const insignia = [
  <path d="M3 35 16 8 24 24 32 8 45 35H35L32 26 24 40 16 26 13 35Z" />,
  <>
    <circle cx="26" cy="17" r="11" fill={gold} />
    <path d="M4 16 25 26 41 22 31 30 36 36 24 33 9 38 17 29Z" />
  </>,
  <path d="M2 12H18L25 20 32 12H46L35 24H29L25 28 21 24H13ZM14 28 25 39 36 28H29L25 32 21 28Z" />,
  <path d="M3 24 13 14 23 24 13 34ZM17 11 24 4 31 11 24 18ZM25 24 35 14 45 24 35 34ZM17 37 24 30 31 37 24 44Z" />,
]
export function Badge({ i }: { i: number }) {
  return (
    <svg aria-hidden="true" width="40" height="40" viewBox="0 0 48 48">
      <rect width="48" height="48" fill={carriers[i].color} rx="13" />
      <g fill="white">{insignia[i]}</g>
    </svg>
  )
}
