import { projects } from './port'

// Painted roof signs, in a 32×32 square centered at the origin.
function RoofSign({ k, tone }: { k: string; tone: string }) {
  switch (k) {
    case 'cafe':
      return (
        <>
          <path d="M8-3h4a5 5 0 0 1 0 10H7" strokeWidth="4" stroke="#854835" fill="none" />
          <path d="M-13-6H10Q10 12 0 12H-4Q-13 11-13-6" fill="white" />
          <ellipse cx="-1.5" cy="-6" rx="11.5" ry="3.5" fill="#854835" />
          <path d="M-6-9q-3-4 0-9M0-8q-3-4 1-12" fill="none" stroke="white" className="pa-steam" />
          <rect x="-14" y="11" width="26" height="3" rx="1.5" fill="#643439" />
        </>
      )
    case 'gift':
      return (
        <>
          <path fill="#ee7450" d="M-11-7h22v19h-22z" />
          <path d="M-14-8h28v6h-28zM-2-7h4v19h-4z" fill="#ffd059" />
          <path d="M0-8c-11 0-8-13-1-1 6-12 13 0 1 1" fill="none" stroke="#fff3a0" strokeWidth="3" />
        </>
      )
    case 'vip':
    case 'tower':
      return <path d="M-15-11l8 8 7-12 7 12 8-8-4 19h-22ZM-11 11h22v3h-22z" fill="#ffcd43" />
    case 'hotel':
      return (
        <>
          <circle r="15" fill={tone} />
          <path d="M-6-8V8M6-8V8M-6 0H6" fill="none" stroke="white" strokeWidth="4" />
        </>
      )
    case 'deck':
      return (
        <>
          <path d="M-9 14 0-3l10 17" stroke="#255284" fill="none" strokeWidth="4" />
          <path d="M-14 0 12-14l4 10-28 9z" fill={tone} />
          <path d="M8-13l5 11" stroke="#ffbf47" strokeWidth="4" />
        </>
      )
    case 'cargo':
      return (
        <>
          <path fill="#e1863a" d="M-13-8 0-14 13-8V7L0 14l-13-7z" />
          <path d="M0-2V14L-13 7V-8Z" fill="#ffc95c" />
          <path d="M0-2 13-8 0-14-13-8z" fill="#fff1ab" />
          <path d="M-7-11 6-5v6" stroke="#c57e42" fill="none" strokeWidth="3" />
        </>
      )
    case 'lab':
      return (
        <>
          <path d="M-5-15v11L-15 10Q-16 14-10 14h20q6 0 5-4L5-4v-11z" fill="white" />
          <path d="M-6 1h12l6 10h-24z" fill="#0dcab7" />
          <circle cx="2" cy="-5" r="2" fill="#2c9dcc" />
          <path d="M-7-15H7" stroke="#316797" strokeWidth="3" />
        </>
      )
    case 'ops':
      return (
        <>
          <circle r="15" fill="#214879" />
          <circle r="10" fill="none" stroke="#89ecde" />
          <path d="M0 0H-13Q-12-14 2-13Z" fill="#17e2bc" />
          <circle r="3" cx="7" cy="2" fill="#ffdf69" />
        </>
      )
    case 'bags':
      return (
        <>
          <rect width="12" height="10" x="-6" y="-14" fill="none" stroke="#254877" rx="4" />
          <rect width="28" height="20" x="-14" y="-9" rx="4" fill="#fb724b" />
          <path stroke="#ffdc6b" strokeWidth="4" d="M-7-9v20M7-9v20" />
        </>
      )
    default:
      return (
        <path
          d="M-3 13-7 6l-8-2 1-3 7 1 6-6-12-7 3-2 15 5Q19-21 15-11l-7 7 3 15-3 2-6-12-6 5 3 6z"
          fill={k === 'museum' ? '#ffc845' : 'white'}
        />
      )
  }
}
const paint = [
  '#de5945',
  '#068e90',
  '#7755b8',
  '#da6369',
  '#0d84b2',
  '#098c91',
  '#2873bd',
  '#1760d2',
  '#e07531',
  '#244991',
  '#1a66c8',
  '#16a8a5',
  '#c04c46',
  '#123e79',
]
export function PortArt({ item, level: l }: { item: (typeof projects)[number]; level: number }) {
  const tone = paint[projects.indexOf(item)],
    k = item.key,
    shop = k === 'cafe' || k === 'gift',
    freight = k === 'cargo' || k === 'bags' || k === 'hangar',
    floors =
      shop || freight || k === 'museum' ? 0 : (k === 'tower' || k === 'hotel' ? 2 : 0) + Math.max(1, l),
    y = 49 - 6 * floors
  return (
    <svg aria-hidden="true" viewBox="0 0 132 110" className="pa-mini">
      <circle r="14" fill="#ffcf60" cx="27" cy="26" />
      <path d="M6 29q1-6 7-5 5-16 16-4 11-3 14 9ZM85 34q1-5 9-6 6-18 21-5 9-1 10 11Z" fill="#fff" />
      <ellipse cx="66" cy="96" rx="61" ry="10" fill="#315375" opacity=".18" />
      <rect x="10" y="86" width="112" height="12" rx="6" fill="#42668b" />
      <rect x="10" y="85" width="112" height="9" rx="4.5" fill="#fff1ce" />
      {l > 1 && (
        <>
          <path fill={tone} d="M15 65h102v24H15z" />
          <path fill="#ffffe1" d="M13 63h106v5H13zM19 72h94v10H19z" />
        </>
      )}
      <path fill={k === 'tower' ? '#2f6096' : '#ffd697'} d={`M26 ${y}h80V90H26Z`} />
      <path fill={tone} d={`M88 ${y}h18V90H88Z`} />
      {Array.from({ length: floors + 1 }, (_, i) => (
        <path
          key={i}
          d={`M31 ${y + 6 + i * 6}H84m7 0h10`}
          stroke={k === 'tower' || i % 2 ? '#91e6fa' : '#27557e'}
          strokeWidth="4"
          strokeDasharray="8 3"
        />
      ))}
      <path fill="#1c4771" d="M31 65h53v25H31z" />
      <path fill="#68c8ed" d="M34 67h15v17H34zM51 67h10v17H51zM67 67h14v22H67zM91 67h10v17H91z" />
      <path fill="#fff" opacity=".45" d="M34 76l9-9h5L34 81zM67 76l9-9h5L67 81zM91 76l9-9h1v4L91 81z" />
      {shop ? (
        <>
          <path d="M22 47h70l18 9v8H19v-8z" fill="#fff8d7" />
          {[0, 1, 2, 3, 4].map((i) => (
            <path key={i} d={`M${19 + i * 16} 56l3-9h8l-3 9v5a4 4 0 0 1-8 0Z`} fill={tone} />
          ))}
          <path fill={tone} d="M29 79h34v11H29z" />
          <path fill="#fff3ce" d="M28 77h36v4H28z" />
          <circle cx="47" cy="70" r="5" fill="#f8af77" />
          <path fill="#233954" d="M40 69q5-11 13-3v3zM42 77q5-6 10 0z" />
        </>
      ) : (
        <>
          <path d={`M20 ${y}l12-7h68l12 7v5H20Z`} fill={tone} />
          <path d={`M20 ${y + 3}h92`} stroke={l > 2 ? '#ffce5d' : '#fff'} strokeWidth="3" />
        </>
      )}
      {freight && (
        <>
          <path fill="#163859" d="M31 56h55v34H31z" />
          {k === 'hangar' ? (
            <path fill="white" d="M33 74l19 1 6-13 2 12 18 2v3l-16 1-3 7h-4l1-7H34Z" />
          ) : (
            <>
              <path stroke="#7fa7c4" strokeDasharray="6 2" d="M32 83h54" strokeWidth="4" />
              <g transform="translate(55 72) scale(.55)">
                <RoofSign k={k} tone={tone} />
              </g>
            </>
          )}
        </>
      )}
      {k === 'deck' && (
        <>
          <path d="M27 41V30H77V41" fill="none" stroke="#4478a5" strokeWidth="2" />
          <path d="M19 44h93" stroke="#fff" strokeWidth="4" />
          <path d="M47 47h21v42H47z" fill="#247ea2" />
          <path stroke="#e7fafb" strokeWidth="4" d="M52 53v31m9-31v31" />
        </>
      )}
      {k === 'vip' && (
        <>
          <path d="M33 50h50v39H33Z" fill="#321e61" />
          <path d="M34 50q2 17 10 20l4 19H34zM82 50q-2 17-10 20l-4 19h14z" fill="#de5965" />
          <path d="M48 78q9 11 22 0" fill="none" stroke="#eb5156" strokeWidth="3" />
          <path stroke="#f5c252" strokeWidth="4" d="M46 74v17m25-17v17" />
        </>
      )}
      {k === 'gift' && (
        <g transform="translate(72 78) scale(.58)">
          <RoofSign k={k} tone={tone} />
        </g>
      )}
      {k === 'museum' && (
        <path fill="#fee8b8" d="M32 52h6v36h-6zM46 52h6v36h-6zM60 52h6v36h-6zM75 52h6v36h-6z" />
      )}
      {k === 'intl' && (
        <>
          <path fill="#3e9fcc" d="M19 55h95v14H19z" />
          <path fill="#fff" d="M27 62l8-1 9-5h3l-5 5h10q6 0 6 3H27l-2-6h2z" />
          <path d="M65 63h36m-4-4 5 4-5 4" stroke="white" strokeWidth="2" fill="none" />
        </>
      )}
      <g transform={`translate(57 ${y - 11}) scale(${floors > 3 ? 0.58 : 1})`}>
        <RoofSign k={k} tone={tone} />
      </g>
      {[14, 116].map((x) => (
        <g key={x} transform={`translate(${x} 87)`}>
          <path stroke="#6a3a35" d="M0-17V5" strokeWidth="3" />
          <ellipse cy="-14" rx="7" ry="12" fill="#03857e" />
          <ellipse cx="-2" cy="-18" rx="5" ry="8" fill="#4dcb90" />
        </g>
      ))}
      {l > 0 && (
        <g transform="translate(98 25)">
          <circle r="15" fill="#fff" />
          <circle r="12" fill="#f6ae25" />
          <path d="M0-10l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#fff6b8" />
        </g>
      )}
      {l === 3 && (
        <path fill="#ffd044" d="M11 30l2 9 7 2-7 2-2 9-2-9-7-2 7-2ZM115 4l2 9 7 2-7 2-2 9-2-9-7-2 7-2Z" />
      )}
    </svg>
  )
}
