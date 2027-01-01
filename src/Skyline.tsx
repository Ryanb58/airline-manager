import { memo, useId } from 'react'
import { Aircraft } from './Aircraft'

/** A little painted enamel airport for the atlas, boarding pass and return mail. */
export const Skyline = memo(function Skyline({
  paint,
  model = 0,
  plane = true,
}: {
  paint: string
  model?: number
  plane?: boolean
}) {
  const prefix = useId(),
    id = (s: string) => prefix + s,
    url = (s: string) => `url(#${id(s)})`
  return (
    <div className="bay-window" aria-hidden="true">
      <svg viewBox="0 0 440 226" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id={id('sky')} x1="0" y1="0" x2="0.18" y2="1">
            <stop stopColor="#3e9cfc" />
            <stop offset=".49" stopColor="#8ddcfe" />
            <stop offset=".76" stopColor="#fdf1c9" />
            <stop offset=".95" stopColor="#ffd1a7" />
          </linearGradient>
          <linearGradient id={id('bay')} x2=".1" y2="1">
            <stop stopColor="#7ddcdf" />
            <stop offset="1" stopColor="#188ac0" />
          </linearGradient>
          <linearGradient id={id('glass')} x2=".15" y2="1">
            <stop stopColor="#1a426e" />
            <stop offset=".6" stopColor="#306889" />
            <stop offset="1" stopColor="#65c1d0" />
          </linearGradient>
          <linearGradient id={id('tower')}>
            <stop stopColor="#ffe7c0" />
            <stop offset=".33" stopColor="#fff9e8" />
            <stop offset=".36" stopColor="#e5f3ff" />
            <stop offset=".78" stopColor="#bddbf4" />
            <stop offset=".8" stopColor="#7faace" />
          </linearGradient>
          <path id={id('cloud')} d="M-7 27q7-10 23-10Q28-3 46 6Q67-12 79 8Q95 0 107 16Q133 15 138 27H-7Z" />
          <g id={id('pier')} fill="#e95538">
            <path d="M-7 0h4l-1 65h-5ZM3 0h4l2 65H4Z" />
            <path d="M-5 4H5v3H-5zM-6 12H6v3H-6zM-6 21H6v3H-6zM-6 36H6v3H-6zM-6 54H6v4H-6z" />
            <path fill="#b74733" d="M-8 0h2l-1 65h-3zM3 0h2l1 65H4z" />
          </g>
          <g id={id('tree')}>
            <path d="M0 0l1-24" stroke="#234664" strokeWidth="3" />
            <path d="M-6-10Q-16-15-7-26Q-7-39 1-41Q10-36 9-26Q17-7-6-10" fill="#15766e" />
            <path d="M-9-16Q-13-18-7-27Q-6-38 1-41Q8-38 8-30Q1-31-1-24Q-7-23-9-16" fill="#75c46b" />
          </g>
          <g id={id('mast')}>
            <path stroke="#254d74" strokeWidth="1.8" d="M0 0v-20m-6 6H5m-9-5h8" />
            <circle cy="-21" r="2.3" fill="#f74642" />
          </g>
        </defs>
        <rect width="440" height="226" fill={url('sky')} />
        <circle fill="#fff5c9" opacity=".23" cx="76" cy="117" r="54" />
        <circle fill="#fff7d0" cx="76" cy="117" r="38" />
        <g fill="#fff">
          <use href={'#' + id('cloud')} transform="translate(-44 79) scale(.82)" opacity=".91" />
          <use href={'#' + id('cloud')} transform="translate(83 57) scale(.54)" opacity=".6" />
          <use href={'#' + id('cloud')} transform="translate(268 65) scale(.91)" opacity=".84" />
          <use href={'#' + id('cloud')} transform="translate(336 94) scale(1.24)" opacity=".88" />
          <use href={'#' + id('cloud')} transform="translate(37 45) scale(.24)" opacity=".85" />
        </g>
        <path
          d="M-8 130l45-10 24 11 19-3 18 3 30-7 15 4 37-14 29 13 22-8 15 4 58-12 58 16 26-10 80 16v52H-8"
          fill="#93bcc9"
        />
        <path d="M0 123l30 17 19-1 26 9 70-16 9 2 53-10 27 13 38 2 50-14 81 16 37-16v37H0" fill="#528cad" />
        <path fill={url('bay')} d="M0 153H440v60H0z" />
        <path
          fill="#fff4cb"
          d="M15 154h130l-56 2 25 2-46 1 35 1-57 2 37-4-38-1zM33 168h75l-35 2h-22zM69 173h26l-11 2z"
        />
        <g stroke="#c2f7f6">
          <path d="M1 166h24m125-11h31m47 6h41m-94-3h27m41 7h9M33 177h64m14-5h12m-29-4h75m54-15h35m-56 20h9" />
        </g>
        <g fill="#34769a">
          {[20, 12, 25, 33, 17, 45, 26, 16, 23, 36, 29, 31, 27, 42, 16, 31, 20, 19, 27, 12, 22, 35, 19].map(
            (h, i) => (
              <rect key={i} x={201 + i * 7} y={154 - h} width="6" height={h} rx="1" />
            ),
          )}
        </g>
        <path d="M220 154l8-51 8 51m44 0v-43q4-18 9 0v43" fill="#27547c" />
        <path
          d="M-10 125Q33 145 57 97Q117 160 160 82Q199 150 255 135"
          stroke="#e1593d"
          fill="none"
          strokeWidth="2"
        />
        {Array.from({ length: 13 }, (_, i) => {
          const t = (i + 1) / 14
          return (
            <path
              key={i}
              stroke="#d5593e"
              strokeWidth=".9"
              d={`M${57 + 120 * t - 17 * t * t} ${97 + 126 * t - 141 * t * t} V${143 - 9 * t}`}
            />
          )
        })}
        <use href={'#' + id('pier')} transform="translate(57 95) scale(.85 .95)" />
        <use href={'#' + id('pier')} transform="translate(160 80) scale(1.13 1.15)" />
        <path d="M-8 148l228-20v5L-8 152Z" fill="#bd4131" />
        <path d="M0 147l220-19" stroke="#ff9961" strokeWidth="2" />
        <path d="M-2 140l20 4 14 7 42 14H-2zM124 158l9-8 26-6 36 3 42 10" fill="#275e79" />
        <path fill="#fff" d="M115 162l9-15v15zm11-13 1 13h7zm-13 15h24l-5 3h-15z" />
        <path d="M440 137l-44 4-37 9-35 2-38 10-89-2-76 29-79-10-42-8v66h440z" fill="#167975" />
        <path d="M0 176l37 7 53-5 53 8 56-16 86-4v46H0z" fill="#71b866" />
        <path fill="#8196ab" d="M0 189h238v37H0z" />
        <path d="M0 193h227m-95 8H0" stroke="#f0f7f4" strokeWidth="2" strokeDasharray="14 10" />
        <path d="M0 225l138-40" stroke="#ffde86" strokeWidth="3" />
        <g transform="translate(353 36)">
          <use href={'#' + id('mast')} y="12" />
          <use href={'#' + id('mast')} x="13" y="18" />
          <path d="M-17 51h34l7 123h-48Z" fill={url('tower')} />
          <path d="M-17 60h34l1 21h-36z" fill="#7494b8" />
          <path d="M-22 64H22L31 50H-31z" fill={url('tower')} />
          <path fill="#214979" d="M-30 52h60v5h-60z" />
          <path d="M-32 22h64l-7 30h-50z" fill={url('glass')} />
          <path d="M-30 24h18l-12 21zM0 24h15L-5 49h-9z" fill="#9be5e8" opacity=".55" />
          <path d="M-28 24l6 27m7-27 4 27M-2 24v27m15-27-3 27m16-27-6 27" stroke="#132f56" strokeWidth="3" />
          <path d="M-37 18l7-7h60l7 7v5h-74" fill={url('tower')} />
          <path d="M-37 19h74v6h-74" fill={paint} />
          <path d="M-14 10V5h30v5M-8 89v32" stroke="#3c658a" strokeWidth="4" fill="#7aa4b7" />
          <circle cy="-10" r="4" fill="#ff6147" className="sky-beacon" />
        </g>
        <path d="M148 227v-36l84-29h208v66" fill={url('glass')} />
        <path d="M151 192l85-30h201v12l-204 4-85 24" fill="#123466" />
        <path
          fill="#98deef"
          opacity=".5"
          d="M239 176h44l-36 50h-44zm74 0h11l-39 50h-11zm60 0h51l-39 50h-51z"
        />
        <g stroke="#214160" strokeWidth="3">
          {Array.from({ length: 16 }, (_, i) => (
            <path key={i} d={`M${221 + i * 15} 171v57`} />
          ))}
          <path d="M202 193h238m-238 18h238" />
        </g>
        <path fill="#fdf8e9" d="M137 184l92-31h211v16l-213 3-89 23z" />
        <path fill="#8fbbdb" d="M227 161h213v10l-213 2zM137 189l90-28v12l-90 24z" />
        <path d="M244 141h74v34h-74z" fill={paint} />
        <text
          x="281"
          y="166"
          fill="white"
          textAnchor="middle"
          fontWeight="1000"
          fontSize="23"
          letterSpacing="2"
        >
          SFO
        </text>
        <path d="M183 226v-23l25-7v30" fill="#d7eef6" />
        <path d="M181 200l32-8v7l-32 8" fill={paint} />
        <path d="M0 228v-12l62-2 93 3 51 4h234v7z" fill="#125568" />
        {[4, 45, 72, 379, 410, 430].map((x, i) => (
          <use
            key={x}
            href={'#' + id('tree')}
            transform={`translate(${x} 226) scale(${1.1 + 0.31 * (i % 3)})`}
          />
        ))}
        <path
          d="M-10 229q5-30 31-18 17-16 31 4 30-14 58 13m210-1q14-11 28-9 11-16 30-9 8-13 27-4 23-23 42 0v27"
          fill="#10566a"
        />
      </svg>
      {plane && (
        <div className="sky-pipit">
          <Aircraft color={paint} model={model} />
        </div>
      )}
    </div>
  )
})
