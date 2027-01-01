import { memo, useId } from 'react'
import type { PatchId } from './patches'

const cream = '#fff3ce',
  sun = '#ffc346',
  peach = '#ff9651',
  red = '#ed5143',
  navy = '#112e50',
  ink = '#19234b',
  coral = '#f07565',
  ice = '#b9f9eb',
  turquoise = '#21b9b6',
  teal = '#076374'
const shape = {
  round: 'M72 9a63 63 0 1 1 0 126a63 63 0 1 1 0-126Z',
  shield: 'M14 27Q72 -5 130 27V72Q130 110 72 135Q14 110 14 72Z',
  arch: 'M15 65A57 56 0 1 1 129 65V119Q129 129 119 129H25Q15 129 15 119Z',
  hex: 'M66 11Q72 8 78 11L124 37Q129 40 129 47V97Q129 104 124 107L78 133Q72 136 66 133L20 107Q15 104 15 97V47Q15 40 20 37Z',
}
const p = (d: string, fill = cream, stroke = 'none', strokeWidth = 2) => (
  <path {...{ d, fill, stroke, strokeWidth }} />
)
const l = (d: string, stroke = cream, w = 2) => p(d, 'none', stroke, w)
const c = (cx: number, cy: number, r: number, fill = cream) => <circle {...{ cx, cy, r, fill }} />
const glint = (x: number, y: number, r = 1, fill = cream) => (
  <g transform={`translate(${x} ${y}) scale(${r})`}>{p('M0-9Q1-1 7 0Q1 1 0 9Q-1 1-7 0Q-1-1 0-9', fill)}</g>
)
const gulls = <>{l('M24 50q7-3 12 3q3-7 10-7m-9-7q5-2 8 2q2-5 7-5', navy, 2.4)}</>
const clouds = (
  <>{p('M5 61h48q-2-7-10-6q-8-16-21-3q-13-3-17 9M88 46h65V32l-16 2q-15-11-24 4q-7-2-10 4q-12-1-15 4')}</>
)
const ridge = (
  <>
    {p('M-5 94L35 55l12 9l30-36l23 30l8-5l45 43v31H-5', '#407cac')}
    {p('M35 55l12 9l30-36l23 30l8-5l19 19l-22-9l-3 10l-18-17l-1 8l-8-13l-8 14l1-10l-20 21l-16-13l-12 8')}
    {p('M80 46l26 28l28-4l19 28H10L52 76l-6 13l31-26l-6 13l17-15', '#225383')}
  </>
)
const trees = (fill: string) => (
  <>
    {[13, 31, 46, 93, 109, 128].map((x, i) => (
      <g key={i} transform={`translate(${x} 112) scale(${[1.6, 1.2, 0.76, 0.66, 1.05, 1.4][i]})`}>
        {p('M0-40L-8-24l4-1l-7 11l6-2l-9 13l12-1V7H2V-4l12 1l-9-13l6 2l-7-11l4 1Z', fill)}
      </g>
    ))}
  </>
)
const sea = (
  <>
    {p('M0 85H144V140H0', turquoise)}
    {l('M9 92h28m6 0h5m3 8h13m15-6h36m-28 8h13', ice)}
    {p('M0 108q31-11 69 0t78-4v40H0', teal)}
    {l('M33 113h22m8 5h12m14 3h17', ice)}
  </>
)
const jet = (x: number, y: number, deg: number, k = 1) => (
  <g transform={`translate(${x} ${y}) rotate(${deg}) scale(${k})`}>
    {p(
      'M-3 3L-22 15V8L-4-8L-3-19Q0-29 3-19L4-8L22 8V15L3 3L2 15L8 21V24L0 22L-8 24V21L-2 15Z',
      cream,
      ink,
      1.8,
    )}
    {p('M2-5L21 10V13L2 2ZM-2-5L-21 10V13L-2 2', sun)}
  </g>
)
const star = 'M0-19L5-6L19-6L8 3L12 17L0 9L-12 17L-8 3L-19-6L-5-6Z'
const die = (x: number, y: number, deg: number, dots: number[][]) => (
  <g transform={`translate(${x} ${y}) rotate(${deg})`}>
    <rect x="-24" y="-18" width="48" height="48" rx="10" fill="#d3384a" stroke={ink} strokeWidth="3" />
    <rect x="-24" y="-26" width="48" height="48" rx="10" fill={cream} stroke={ink} strokeWidth="3" />
    {dots.map(([cx, cy], i) => (
      <circle key={i} cx={cx} cy={cy - 2} r="4.5" fill="#b82045" />
    ))}
  </g>
)
const petal = (angle: number) => (
  <g key={angle} transform={`rotate(${angle})`}>
    {p('M0 1Q-23-16-7-23Q17-24 0 1', '#fa476f', '#962054', 1.6)}
    {l('M0 0l-2-11', '#ffb249', 3)}
  </g>
)
const paisley = (
  <>
    {p('M0 112L18 87Q40 78 64 90L109 77L145 94V144H0', teal)}
    {p('M-2 121Q29 96 69 110T146 99V145H0', navy)}
  </>
)
// Scene art is immutable and shared by pocket-size, inspection and pinned versions.
const scenes: Record<PatchId, [keyof typeof shape, string, string, string, React.ReactNode]> = {
  wings: [
    'round',
    navy,
    sun,
    '#40c9d6',
    <>
      {c(86, 66, 42, sun)}
      {c(86, 66, 34, '#ffdc79')}
      {clouds}
      {sea}
      {p(
        'M59 63Q32 47 28 27Q56 31 76 56L85 54Q97 53 101 63L127 68L103 74Q88 99 64 95L36 113L46 88Q22 83 12 73L41 70Q26 64 21 50Z',
        navy,
        navy,
        3,
      )}
      {p('M36 34Q51 54 72 57Q58 40 36 34M28 57Q53 63 73 76Q47 83 28 57M18 75Q40 72 55 85L42 85', '#198fce')}
      {p('M53 85Q71 91 85 64L100 70Q89 98 61 93', cream)}
      {p('M60 92Q81 91 93 75L98 77Q87 95 60 92M102 65L123 68L102 71', peach)}
      {c(92, 63, 3.2)}
      {c(93, 63, 1.8, ink)}
      {l('M35 62L57 72M46 79l9 2M43 39L60 51', ice, 1.6)}
      {glint(104, 39)}
      {glint(70, 31, 0.65)}
    </>,
  ],
  hub: [
    'arch',
    ink,
    cream,
    peach,
    <>
      {c(72, 65, 44, '#ffca55')}
      {clouds}
      {paisley}
      <g fill="none" stroke={ink} strokeWidth="2.5" strokeDasharray="3 5">
        <path d="M33 66Q32 33 60 34M105 43Q132 65 108 87M102 90Q91 118 41 110Q21 101 32 79" />
      </g>
      {p('M64 70H80L87 120H57Z', cream, ink, 3)}
      {p('M71 76H79L83 118H71', coral)}
      {l('M71 62V33M80 52V41', ink, 3)}
      {c(71, 34, 4, red)}
      {p('M47 54H97L88 76H56Z', turquoise, ink, 4)}
      {l('M61 56l4 17M83 56l-4 17M51 65H93', navy, 3)}
      {l('M42 53H102M55 77H89', ink, 6)}
      {l('M51 73H93', red, 4)}
      {l('M5 117H139', sun, 4)}
      {jet(98, 34, 120, 0.57)}
      {jet(32, 75, 0, 0.57)}
      {jet(102, 100, -140, 0.57)}
    </>,
  ],
  silver: [
    'shield',
    '#282f51',
    '#86e2c2',
    '#f89359',
    <>
      {c(90, 58, 30, '#ffdc82')}
      {gulls}
      {p('M-4 74H19V63H29L32 50H43L48 68H67L81 83L101 77L110 57H130L141 48V131H0', '#ba5154')}
      {p('M0 77Q34 71 78 89L150 71V150H0', '#8c3753')}
      {p('M0 99Q61 88 97 101L144 90V143H0', sun)}
      {p('M94 91Q39 99 81 111L105 122L76 130Q9 99 94 91', ink)}
      {l('M70 99Q46 105 95 124', cream, 2)}
      {l('M48 98V44M48 77Q30 78 30 68V56M50 63Q65 64 65 54V49', ink, 16)}
      {l('M48 98V44M48 77Q30 78 30 68V56M50 63Q65 64 65 54V49', '#207674', 10)}
      {l('M46 97V45M37 77Q27 73 28 57M55 63Q63 61 63 50', ice, 2)}
      {glint(100, 45, 1.25, cream)}
    </>,
  ],
  pacific: [
    'hex',
    '#113d4a',
    '#ffce65',
    '#5dcadd',
    <>
      {c(54, 67, 34, sun)}
      {clouds}
      {ridge}
      {p('M-4 84L51 91L127 79L144 87V141H0', turquoise)}
      {l('M44 97h32m4-4h30m-46 13h12', ice)}
      {trees('#06766a')}
      {p('M-2 94Q68 122 141 109V142H0', '#113d4a')}
      <g transform="translate(8 31) scale(.9)">{trees('#113d4a')}</g>
      {gulls}
    </>,
  ],
  sun: [
    'arch',
    '#492648',
    sun,
    '#ed6665',
    <>
      {c(73, 71, 47, peach)}
      {c(73, 71, 36, '#ffdb74')}
      {p('M0 76L28 59L57 77L100 64L145 69V100H0', '#ae4560')}
      {sea}
      {l('M-8 31Q8 71 37 36Q62 98 100 59Q120 81 143 69', '#7b2f4c', 3)}
      {l('M24 47V88M52 62V83M66 72V81M87 68V78M116 69V77', '#7b2f4c', 1.6)}
      {l('M0 95L145 74', '#522450', 6)}
      {l('M0 92L145 71', cream, 1.8)}
      {l(
        'M33 111V34M45 109V31M97 93V57M105 93V56M33 40L45 37M33 55L45 52M33 70L45 67M97 66L105 65M33 100L45 98',
        '#682c45',
        6,
      )}
      {l('M31 110V34M43 109V31M95 92V56M103 92V54', red, 2.5)}
      {p('M0 105L31 105L50 111L68 129H0', '#492648')}
      {jet(87, 40, 63, 0.58)}
    </>,
  ],
  pup: [
    'round',
    '#592c35',
    sun,
    '#78ccd6',
    <>
      {clouds}
      {paisley}
      {p(
        'M36 75Q12 34 32 28Q41 23 55 43L87 42Q103 20 113 29Q125 37 108 72Q124 102 93 111L87 146H52L50 110Q26 102 36 75',
        peach,
        '#4a2433',
        4,
      )}
      {p('M32 33L46 50L33 64M112 33L97 50L111 65', '#cc5146')}
      {p('M65 56Q72 48 77 56L84 83Q101 76 111 89Q105 112 71 110Q40 112 33 87Q41 79 60 83', cream)}
      {l('M38 54Q69 41 105 54', '#432236', 10)}
      {[52, 91].map((x) => (
        <g key={x}>
          {c(x, 61, 18, '#482537')}
          {c(x, 61, 14, sun)}
          {c(x, 61, 11, teal)}
          {l(`M${x - 6} 62l6-7m-1 13l8-9`, ice, 3)}
        </g>
      ))}
      {p('M64 83Q72 78 80 83Q72 96 64 83', ink)}
      {p('M63 94Q70 116 79 94', red, ink, 2)}
      {l('M56 92q9 7 16-2q7 8 16 2', ink, 2.5)}
      {l('M48 111Q72 118 95 111L128 118', ink, 13)}
      {l('M48 111Q72 118 95 111L128 118', red, 8)}
    </>,
  ],
  isle: [
    'round',
    '#183e65',
    cream,
    '#8ae5da',
    <>
      {c(91, 51, 30, sun)}
      {gulls}
      {p('M60 76L97 42L106 44L114 54L124 57L153 87H50', '#087673')}
      {p('M0 75Q92 94 110 62L141 75V145H0', '#17b6be')}
      {p('M-10 85Q83 121 60 69Q46 53 36 76Q38 42 72 48Q92 47 102 72Q108 91 150 100V142H0', cream)}
      {p('M0 95Q97 125 70 65L54 56Q81 47 92 76Q109 109 147 106V144H0', '#187bbb')}
      {p('M0 102Q94 135 80 72Q103 111 67 144H0', navy)}
      {l('M38 110Q63 117 74 101M89 69Q102 94 128 100', ice, 3)}
      <g transform="translate(99 96)">
        {[0, 72, 144, 216, 288].map(petal)}
        {l('M0 0l10-12', cream, 2)}
        {c(10, -12, 3, sun)}
      </g>
      {glint(76, 26)}
    </>,
  ],
  ice: [
    'shield',
    ink,
    ice,
    '#23336d',
    <>
      {p('M1 22Q54 0 75 34T146 33L149 65Q101 85 68 48Q42 21 2 63', '#08607c')}
      {p('M0 33Q44 6 67 34T145 39Q98 78 66 43Q35 18 0 55', '#20d7b1')}
      {l('M0 51Q40 16 67 44Q97 73 140 47', ice, 3)}
      <g transform="translate(-8 34) scale(1.13 .8)">{ridge}</g>
      {p('M0 91L47 97L150 90V145H0', turquoise)}
      {l('M51 109H88M65 117H80M39 102H74', ice)}
      {trees(ink)}
      {glint(74, 24)}
      {glint(44, 49, 0.6)}
      {glint(104, 68, 0.65)}
      {glint(99, 31, 0.45)}
      {c(93, 31, 9)}
      {c(97, 26, 8, '#23336d')}
    </>,
  ],
  vegas: [
    'hex',
    '#511147',
    sun,
    '#8f2053',
    <>
      <circle cx="72" cy="72" r="46" fill={ink} stroke={sun} strokeWidth="5" />
      <circle cx="72" cy="72" r="51" fill="none" stroke={cream} strokeDasharray="0.1 10" strokeWidth="4" />
      {die(54, 63, -18, [
        [-10, -10],
        [0, 0],
        [10, 10],
      ])}
      {die(91, 84, 16, [
        [-11, -11],
        [11, -11],
        [0, 0],
        [-11, 11],
        [11, 11],
      ])}
      {glint(99, 46, 1.4, sun)}
      {glint(48, 99, 1.1, sun)}
      {glint(72, 116, 0.6)}
      {glint(86, 36, 0.6)}
    </>,
  ],
  mail: [
    'arch',
    '#293569',
    cream,
    '#62bfd3',
    <>
      {c(72, 70, 41, sun)}
      {clouds}
      {paisley}
      <g transform="rotate(-9 72 72)">
        {p('M28 64L72 32L116 64V106H28Z', '#dc5755', ink, 3)}
        <rect x="40" y="42" width="64" height="53" rx="4" fill={cream} stroke={ink} strokeWidth="2" />
        {l('M49 53H83M49 59H94M49 65H75', '#6593ab', 2.5)}
        {p('M28 64L72 85L116 64V106H28Z', cream, ink, 3)}
        {p('M28 106L72 78L116 106Z', '#f6d29b', ink, 2)}
        {p('M72 75Q81 61 88 74Q92 84 72 95Q52 84 56 74Q63 61 72 75', red, ink, 2)}
        <path d="M33 102l3-4m10 4l3-4m10 4l3-4m22 4l3-4m10 4l3-4m8 4l3-4" stroke={red} strokeWidth="4" />
      </g>
      {glint(104, 30, 0.8)}
      {glint(31, 50, 0.7)}
    </>,
  ],
  puffin: [
    'shield',
    navy,
    peach,
    '#4ac3cd',
    <>
      {clouds}
      {sea}
      {gulls}
      {p('M13 118L41 74Q36 36 65 32Q95 25 102 64L84 79Q116 120 64 139H25', ink)}
      {p('M87 72Q89 85 93 99Q90 124 56 128Q76 100 54 67Q40 35 72 40Q88 41 93 57L83 63', cream)}
      {p('M84 52Q116 52 120 76L81 72Z', red, ink, 3)}
      {p('M84 52L96 54L90 73H80', sun)}
      {p('M81 51L86 51L80 71H73', teal)}
      {l('M76 71L118 74M63 51Q70 47 75 52', ink, 3)}
      {c(68, 58, 6, red)}
      {c(68, 58, 4, ink)}
      {c(69, 57, 1.3)}
      {l('M58 82L42 106M51 82L38 100', '#355078', 3)}
    </>,
  ],
  cargo: [
    'hex',
    navy,
    peach,
    '#fcbb59',
    <>
      {clouds}
      {paisley}
      {l('M21 79L71 24L124 79M71 24V8', ink, 4)}
      {c(71, 25, 7, navy)}
      {c(71, 25, 3, sun)}
      <g transform="rotate(6 70 80)">
        {p('M28 59L91 49L117 64V102L54 114L28 100Z', '#bc3f31', ink, 4)}
        {p('M28 59L91 49L117 64L54 75Z', cream, ink, 3)}
        {p('M54 75L117 64V102L54 114Z', peach, ink, 3)}
        {l('M64 81V104M73 79V102M82 78V100M91 77V98M100 75V97M109 74V95M36 73V96M45 78V101', '#813339', 4)}
        {l('M45 68L106 58', red, 4)}
      </g>
      {jet(104, 41, 64, 0.64)}
    </>,
  ],
  orbit: [
    'round',
    '#232350',
    '#9beeea',
    '#453788',
    <>
      {c(71, 73, 43, '#1e84c2')}
      {p(
        'M39 51l13-13l20-6l5 10l-11 12l-12-1l-3 8l-9 2l3 12l-9-6Z M87 33l16 16l8 16l-8 8l-8-7l-12 6l5 14l-16 14l-8-6l2-18l-9-7l10-11l11 5l-3-11l8-4Z M45 80l11 5l-6 13l5 8l-14-11',
        '#5bddb1',
      )}
      <circle cx="71" cy="73" r="43" stroke={ice} fill="none" strokeWidth="3" />
      {l('M32 62Q-13 112 56 96Q98 87 123 55Q131 41 111 42', sun, 5)}
      {jet(105, 72, 49, 0.94)}
      {glint(29, 42)}
      {glint(72, 21, 0.7)}
      {glint(103, 110)}
      {glint(115, 88, 0.6)}
    </>,
  ],
  atlas: [
    'round',
    '#441e54',
    sun,
    '#6b3084',
    <>
      <circle cx="72" cy="72" r="44" fill={ink} stroke={cream} strokeWidth="3" strokeDasharray="1 6" />
      {[0, 90, 180, 270].map((deg) => (
        <g key={deg} transform={`rotate(${deg} 72 72)`}>
          {p('M72 17L85 61L72 72L59 61Z', sun, ink, 2)}
          {p('M72 19V72L84 61', cream)}
          {p('M98 46L82 68L77 63', coral)}
        </g>
      ))}
      {c(72, 72, 12, ink)}
      {c(72, 72, 8, sun)}
      {c(72, 72, 4, cream)}
      {glint(35, 35, 0.7)}
      {glint(109, 109, 0.7)}
      {glint(109, 35, 0.7)}
      {glint(35, 109, 0.7)}
    </>,
  ],
  ace: [
    'shield',
    '#40233d',
    sun,
    '#9a2944',
    <>
      {p('M0 42H144V95H0', ink)}
      {l('M0 36H144M0 102H144', sun, 3)}
      <g transform="translate(72 112) scale(.68)">{p(star, sun)}</g>
      {p('M19 56L125 56L116 68L83 71H60L28 68', cream, ink, 3)}
      {l('M30 64H117', peach, 4)}
      {l('M72 28V86', ink, 11)}
      {c(72, 61, 25, ink)}
      {c(72, 61, 21, red)}
      {c(72, 61, 15, ink)}
      <g transform="rotate(28 72 61)">
        {p('M72 60C48 8 97 8 72 60C97 112 48 112 72 60', cream, ink, 2)}
        {l('M66 30H78M66 92H78', sun, 4)}
      </g>
      {c(72, 61, 8, sun)}
      {c(72, 61, 4, cream)}
      {glint(32, 81, 0.7)}
      {glint(112, 81, 0.7)}
    </>,
  ],
}

export const PatchArt = memo(function PatchArt({ id, size = 144 }: { id: PatchId; size?: number }) {
  const key = useId(),
    [die, edge, trim, sky, scene] = scenes[id],
    d = shape[die]
  const ref = (part: string) => `url(#${key}${part})`
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 144 144"
      aria-hidden="true"
      strokeLinejoin="round"
      strokeLinecap="round"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <clipPath id={key + 'cut'}>
          <path d={d} />
        </clipPath>
        <pattern
          id={key + 'silk'}
          width="4"
          height="3"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-27)"
        >
          <path d="M0 0H4M0 3H4" stroke="#171548" opacity=".19" />
          <path d="M0 1H4M0 2h1" stroke="#fff1cb" opacity=".24" />
        </pattern>
      </defs>
      {p(d, sky, edge, 14)}
      <g clipPath={ref('cut')}>{scene}</g>
      {l(d, edge, 9)}
      {l(d, trim, 4)}
      <path
        d={d}
        fill="none"
        stroke={cream}
        opacity=".42"
        strokeWidth="12"
        strokeLinecap="butt"
        strokeDasharray="1 2"
      />
      <path d={d} fill={ref('silk')} stroke={edge} strokeWidth="1.4" strokeDasharray="3 3" />
      <path
        d={d}
        transform="translate(8.64 8.64) scale(.88)"
        stroke={cream}
        opacity=".76"
        strokeWidth="1.6"
        strokeDasharray="3 4"
        fill="none"
      />
    </svg>
  )
})
