import { memo } from 'react'
import { cast, shirtColor, complexion } from './stories'

const ink = '#182843',
  gold = '#ffbd30',
  red = '#ee4148',
  blue = '#2967cb',
  mint = '#14a69b',
  cream = '#ffefc2',
  snow = '#fffdf2'
export const Portrait = memo(function Portrait({
  index: i,
  size = 64,
  shirt = shirtColor(i),
}: {
  index: number
  size?: number
  shirt?: string
}) {
  const { skin, hair } = complexion(i)
  const style =
    [
      0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 7, 4, 2, 0, 1, 3, 9, 6, 5, 4, 7, 8, 0, 1, 5, 6, 3, 9, 5, 8, 0, 3, 4, 5, 6,
      1,
    ][i] ?? 3
  const bun = style === 0 || style === 8,
    curls = [1, 2, 8].includes(style),
    bob = [4, 6, 9].includes(style),
    glasses = [1, 2, 4, 6, 15, 16, 20, 24, 28, 31, 35].includes(i),
    eyes = [2, 6, 7, 8, 13, 15, 19, 21].includes(i),
    tall = style === 3 || style === 5
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      aria-hidden="true"
      style={{ borderRadius: '50%', overflow: 'hidden' }}
    >
      <g strokeWidth="0">
        <circle cx="50" cy="50" r="50" fill={['#ffdc8b', '#bde3f9', '#b7ece0', '#ffd5c9'][i % 4]} />
        <path d="M0 58Q36 35 100 40V100H0Z" fill={snow} opacity=".32" />
        <g transform={`rotate(${[-6, 4, -3, 0, 5][i % 5]} 50 60)`}>
          {bun && (
            <>
              <circle cx="32" cy="17" r="17" fill={hair} />
              <path fill={red} d="M12 22Q23 11 41 17L42 25L14 28Z" />
            </>
          )}
          {bob && (
            <path
              d="M14 45Q19 10 50 10Q84 11 85 49Q85 68 94 72Q86 89 50 87Q7 89 6 76Q15 64 14 45"
              fill={hair}
            />
          )}
          <path fill={shirt} d="M10 109Q13 78 50 76Q87 78 90 109Z" />
          <path fill={ink} opacity=".3" d="M11 103Q16 83 37 78L30 88L27 106Z" />
          <path fill={snow} d={style === 3 ? 'M29 80L50 101L70 80L54 73Z' : 'M30 80Q50 103 70 80L49 71Z'} />
          {style === 3 ? (
            <path d="M45 87L55 87L54 100H46Z" fill={red} />
          ) : (
            <path d="M34 77Q50 97 66 77Z" fill={skin} />
          )}
          <ellipse cx="50" cy="45" rx="35" ry="36" fill={hair} />
          {curls &&
            [
              [-30, 32],
              [-27, 23],
              [-10, 19],
              [7, 18],
              [23, 23],
              [29, 36],
            ].map(([x, y]) => <circle key={x} cx={50 + x} cy={y} r="13" fill={hair} />)}
          <path d="M23 48C8 37 9 65 26 62M77 48C92 37 91 65 74 62" fill={skin} />
          {bun && <path fill={gold} d="M15 59l-4 8 5 5 4-5ZM85 59l-5 8 5 5 4-5Z" />}
          <rect x="21" y="21" width="58" height={tall ? 61 : 59} rx={style === 3 ? 20 : 27} fill={skin} />
          <path d="M22 41Q22 79 57 79Q16 83 22 41" fill="#9d3130" opacity=".22" />
          {[35, 65].map((x) => (
            <g key={x}>
              <ellipse cx={x + (x - 50) * 0.22} cy="61" rx="6.6" ry="3.4" fill="#f35e54" opacity=".52" />
              <path
                d={`M${x - 5} 45q4 ${x > 50 ? -4 : -3} 9 -1`}
                stroke={hair === hairTonesWhite ? '#795344' : hair}
                strokeWidth={tall ? 3.8 : 2.3}
                fill="none"
                strokeLinecap="round"
              />
              {eyes ? (
                <path
                  d={`M${x - 4} 56q4 -7 8 0`}
                  stroke="#2d1c2a"
                  strokeWidth="3"
                  strokeLinecap="round"
                  fill="none"
                />
              ) : (
                <>
                  <ellipse cx={x + 1} cy="54" rx="3" ry="4.5" fill="#28192a" />
                  <circle cx={x + 2} cy="52" r="1.1" fill="white" />
                </>
              )}
              {glasses && (
                <circle
                  cx={x}
                  cy="54"
                  r="11.6"
                  fill="#ffffff26"
                  strokeWidth="3"
                  stroke={style === 2 ? red : ink}
                />
              )}
            </g>
          ))}
          {glasses && <path d="M47 54h6" strokeWidth="3" stroke={style === 2 ? red : ink} />}
          <path d="M50 54l-3 7 6 0Z" fill="#923c2a" opacity=".38" />
          {style === 3 || i === 17 ? (
            <path
              d="M25 65Q50 88 75 65Q67 84 50 84Q31 84 25 65M34 68Q43 60 50 64Q56 60 66 68L50 66Z"
              fill={hair}
            />
          ) : null}
          {i % 3 === 1 || eyes ? (
            <>
              <path d="M42 65Q50 67 58 65Q51 81 42 65" fill="#702341" />
              <path d="M43 65Q50 67 57 65L55 68H45Z" fill={snow} />
            </>
          ) : (
            <path
              d="M44 66Q50 73 57 65"
              strokeWidth="2.4"
              strokeLinecap="round"
              stroke="#632333"
              fill="none"
            />
          )}
          <path
            fill={hair}
            d={
              [
                'M17 50Q6 16 43 10Q87 3 82 50Q70 47 67 23Q53 42 24 41L19 54',
                'M17 50Q11 6 41 13Q79 7 83 47Q63 44 62 30Q53 43 35 39Q40 36 42 30Q32 42 22 41Z',
                'M17 47Q9 8 46 11Q78 6 83 47Q65 43 57 25Q47 44 17 47',
                'M18 49Q13 33 18 22L11 16Q31 19 52 8Q70 3 77 24L81 48L68 28Q58 34 28 33Z',
                'M17 68L16 34Q23 5 51 9Q83 10 83 50L76 63L72 36H49L47 28L43 36H27L22 64Z',
                'M15 45Q12 15 56 16Q88 21 82 47L74 35L26 35Z',
                'M17 55Q8 24 36 14Q86 0 83 53Q64 40 57 21Q38 37 27 35Z',
                'M19 51Q8 22 40 13Q86 6 81 52L69 28L59 34L56 31L31 35Z',
                'M17 49Q11 13 43 10Q86 8 82 49L71 30Q50 39 25 33Z',
                'M18 50Q9 24 50 10Q87 14 81 53L72 33L55 41L66 29L28 37Z',
              ][style]
            }
          />
          <path fill="white" opacity=".15" d="M26 27Q32 15 52 15L41 23L42 20Z" />
          {style === 0 && <path fill={red} d="M17 22Q21 18 28 23L40 16L39 29L29 28L18 34Z" />}
          {style === 5 && (
            <>
              <path fill={shirt} d="M14 31Q11 7 48 6Q82 5 85 31Z" />
              <rect x="11" y="25" width="77" height="12" rx="6" fill={gold} />
              <path fill={ink} d="M6 41Q5 21 16 25L15 57Q2 58 6 41M94 41Q95 21 84 25L85 57Q98 58 94 41" />
            </>
          )}
          {style === 8 && <path fill={snow} d="M14 28Q53 22 86 31V38Q51 31 14 36Z" />}
          {style === 2 && <path fill={red} d="M10 31Q9 8 44 4C90 1 80 22 86 35Q53 17 10 31" />}
          {style === 9 && (
            <>
              <path fill={shirt} d="M13 30L27 7Q36 13 56 8Q80 5 81 35Z" />
              <path fill={gold} d="M20 22H80L83 33H16Z" />
              <path fill={ink} d="M1 35Q54 15 99 35Q72 42 1 35" />
            </>
          )}
          {style === 6 && <path fill={cream} d="M7 31L20 24Q29 -3 69 9L79 22L94 31Q48 26 7 31" />}
          {style === 7 && (
            <path fill={cream} d="M12 29Q5 16 18 14Q24 0 39 7Q55 -1 68 9Q87 8 84 28Q48 22 12 29" />
          )}
          {i >= 26 && (
            <>
              <path d="M25 82L43 95L37 99L19 87ZM75 82L57 95L63 99L81 87Z" fill={gold} />
              {i === 26 && (
                <g fill="#025bac">
                  <path d="M15 30Q14 5 49 5T85 28L76 32H23Z" />
                  <path d="M12 24H88L93 31Q50 38 12 31" fill={ink} />
                  <path d="M36 14L50 17L64 14L62 19L50 23L38 19Z" fill={gold} />
                  <path d="M16 35V58M84 35V58" stroke={ink} strokeWidth={8} strokeLinecap="round" />
                  <path d="M17 55Q16 70 39 70" stroke={ink} strokeWidth={3} fill="none" />
                </g>
              )}
            </>
          )}
        </g>
      </g>
    </svg>
  )
})
const hairTonesWhite = '#eee0d4'

// A miniature enamel pin collection. Negative chapter = the object at the gate.
export const Pin = memo(function Pin({
  index,
  chapter = -1,
  size = 60,
}: {
  index: number
  chapter?: number
  size?: number
}) {
  const color = cast[index].bag
  const path = (d: string, c = color, sw = 2) => <path d={d} fill={c} strokeWidth={sw} />
  const dot = (x: number, y: number, r: number, c = color, sw = 2) => (
    <circle cx={x} cy={y} r={r} fill={c} strokeWidth={sw} />
  )
  const box = (x: number, y: number, w: number, h: number, c = color, r = 3) => (
    <rect x={x} y={y} width={w} height={h} fill={c} rx={r} />
  )
  const star = (x: number, y: number, r: number, c = gold) => (
    <g transform={`translate(${x} ${y}) scale(${r / 10})`}>
      {path('M0 -10L3 -4L10 -3L5 2L6 9L0 6L-6 9L-5 2L-10 -3L-3 -4Z', c, 1.5)}
    </g>
  )
  const art = () => {
    switch (index * 4 + chapter + 1) {
      case 0:
        return (
          <>
            {path('M41 25Q53 25 49 40H39Z', gold)}
            {path(
              'M27 8Q26 1 37 4Q39 5 39 13L40 23Q49 26 44 36Q56 54 39 59Q10 63 19 41Q22 37 20 33Q18 27 26 22Z',
            )}
            {path('M32 10L31 23Q24 26 26 31M25 45Q23 49 26 52', 'none')} {dot(40, 11, 2, gold, 1)}
            {star(36, 46, 7, cream)}
          </>
        )
      case 1:
        return (
          <>
            {path('M6 12H58V26Q48 31 58 36V51H6V36Q16 31 6 26Z', red)}
            {path('M14 15H42V38H14Z', cream)}
            {path('M24 31V22L34 20V29M48 18V34', 'none')}
            {dot(21, 31, 3, ink)}
            {dot(31, 29, 3, ink)}
            {path('M14 45Q38 35 20 46Q18 50 34 41L31 46L50 42', 'none', 1.6)}
          </>
        )
      case 2:
        return (
          <>
            {path('M20 24L9 55L18 52L24 60L32 33L41 60L47 52L55 55L44 24Z')}
            {dot(32, 24, 20, gold)}
            {dot(32, 24, 14)}
            {[22, 29, 36, 43].map((x) => (
              <path key={x} d={`M${x} 19v10`} stroke={snow} strokeWidth="3" />
            ))}
          </>
        )
      case 3:
        return (
          <>
            {path('M16 38V9Q28 0 47 9V38L43 57H39V41H20L18 57H13Z', gold)}
            {box(10, 31, 44, 11)}
            {star(31, 18, 9, snow)}
          </>
        )
      case 4:
        return (
          <>
            {path('M14 45V8H50V54H16Z')}
            {path('M20 33V12M31 33V14M41 32V15', 'none', 4)}
            {path('M12 24L52 28L50 57H14Z', gold)}
            {path('M25 6V56H34V7Z', cream)}
          </>
        )
      case 5:
        return (
          <>
            {dot(22, 16, 9, snow)}
            {dot(38, 15, 8, snow)}
            <ellipse cx="30" cy="33" rx="24" ry="16" fill={gold} />
            {path('M21 19Q12 33 21 47M33 19Q24 34 33 47', 'none', 5)}
            {dot(44, 30, 2, ink)}
            {path('M31 48V55M24 55H38', 'none', 4)}
          </>
        )
      case 6:
        return (
          <>
            {path('M9 14L56 6V50L9 58Z', cream)}
            {path('M25 49L35 17M25 49Q22 44 20 36Q25 36 28 42L45 28', 'none', 3)}
            {[0, 1, 2].map((j) => (
              <ellipse key={j} cx={33 - j * 2} cy={15 + j * 6} rx="7" ry="4" fill="#a86de2" />
            ))}
          </>
        )
      case 7:
        return (
          <>
            {path('M29 36H36L37 48H48L52 57H11L15 48H27Z', gold)}
            {[0, 1, 2].map((j) => (
              <path
                key={j}
                d={`M${22 + (j % 2) * 19} ${14 + Math.floor(j / 2) * 21}l6 -10h12l6 10l-6 10h-12Z`}
                fill={j === 1 ? gold : color}
              />
            ))}
          </>
        )
      case 8:
      case 12:
      case 28:
        return (
          <>
            {box(19, 9, 26, 18, cream, 5)}
            {box(6, 19, 52, 36)}
            {path('M7 20H57V34L32 39L7 34Z')}
            {box(26, 32, 12, 11, gold, 2)}
            {index === 2 ? path('M14 24H29V32H14ZM14 24L22 30L29 24', snow, 1) : null}
            {index === 7 && star(46, 44, 6)}
          </>
        )
      case 9:
        return (
          <>
            {box(10, 7, 44, 50, snow, 0)}
            {box(14, 11, 36, 42, '#84d9fa', 0)}
            {path('M16 43L47 42M16 33L22 24Q27 19 33 29L47 25Q42 42 29 41Q21 40 21 32Z', '#c27041')}
            {dot(26, 28, 1, ink)}
            {path('M28 33L40 30L33 37Z', cream, 1)}
          </>
        )
      case 10:
        return (
          <>
            {box(14, 12, 15, 27)}
            {box(35, 12, 15, 27)}
            {box(27, 24, 10, 8, cream)}
            {dot(19, 40, 14)}
            {dot(45, 40, 14)}
            {dot(19, 40, 9, ink)}
            {dot(45, 40, 9, ink)}
            {dot(16, 37, 3, snow, 0)}
            {dot(42, 37, 3, snow, 0)}
          </>
        )
      case 11:
        return (
          <>
            {box(9, 10, 46, 36, '#bd793b')}
            {box(7, 15, 50, 35, cream)}
            {path('M7 15L32 33L57 15M7 50L25 30M56 50L40 30', 'none')}
            {path('M27 15H35V50H27Z', blue)}
            {path('M32 31C7 12 8 43 32 31C53 12 55 44 32 31Z', blue)}
          </>
        )
      case 13:
        return (
          <>
            {path('M30 32A16 16 0 1 1 40 25L58 44L52 50L48 46L43 51L39 46L42 42Z', gold)}
            {dot(22, 18, 6, snow)}
          </>
        )
      case 14:
        return (
          <>
            {box(28, 6, 8, 20, gold)}
            {path('M7 26Q32 8 57 26Q51 42 32 57Q11 42 7 26Z', red)}
            {path('M8 28Q31 39 56 28L51 36Q32 47 13 36Z', gold)}
          </>
        )
      case 15:
        return (
          <>
            {path('M10 48Q32 55 54 48L57 53Q33 62 6 53Z', gold)}
            {path('M13 50L17 30Q11 16 20 6L22 12L32 21L24 25L23 30H48L56 23L49 35L51 50H44L40 39H25L20 50Z')}
            {dot(20, 17, 2, ink, 0)}
            {box(26, 25, 15, 10, red)}
          </>
        )
      case 16:
        return (
          <>
            {box(10, 14, 10, 7, gold)}
            {box(5, 19, 54, 32)}
            {box(23, 12, 20, 10)}
            {dot(33, 35, 15, snow)}
            {dot(33, 35, 11, ink)}
            {dot(30, 32, 4, blue, 0)}
            {dot(48, 25, 2, red, 1)}
          </>
        )
      case 17:
        return (
          <>
            {box(9, 6, 46, 52, snow, 0)}
            {box(14, 12, 36, 34, '#b2e6ff', 0)}
            {path('M15 43L24 22L43 17L49 43Z', mint, 0)}
            {[21, 32, 43].map((x, i) => (
              <g key={i}>
                {dot(x, i === 1 ? 28 : 21, 5, cream, 1)}
                {box(x - 4, i === 1 ? 34 : 27, 8, 11, i === 1 ? gold : red, 2)}
              </g>
            ))}
            {path('M12 34Q32 43 52 33', 'none', 2)}
          </>
        )
      case 18:
        return (
          <>
            {path('M28 19H57V46H24', ink)}
            {box(11, 11, 29, 43, gold)}
            {box(8, 8, 35, 8, ink)}
            {box(8, 50, 35, 6, ink)}
            {dot(26, 31, 10, red)}
            {star(26, 31, 7, snow)}
          </>
        )
      case 19:
        return (
          <g transform="rotate(-10 32 32)">
            {box(14, 3, 36, 58, ink)}
            {box(16, 6, 32, 21, cream, 0)}
            {box(16, 32, 32, 25, mint, 0)}
            {[22, 29, 36, 43].map((x, i) => (
              <g key={x}>
                {dot(x, 17 - (i % 2) * 4, 4, [red, gold, blue, mint][i], 1)}
                {dot(x, 42 + (i % 2) * 5, 4, snow, 1)}
                {path(`M${x} 37L${x + 2} 33`, 'none', 1)}
              </g>
            ))}
          </g>
        )
      case 20:
        return (
          <>
            {box(8, 16, 48, 37)}
            {path('M9 18L20 48L31 18L44 48L55 18', 'none', 3)}
            {box(5, 44, 54, 7, gold)}
            {box(5, 14, 54, 7, gold)}
            {path('M7 5L47 17M20 16L57 4', 'none', 3)}
          </>
        )
      case 21:
        return (
          <>
            {path('M5 40Q4 8 32 10Q52 13 52 38L59 47Q48 56 26 45Z')}
            {path('M25 45Q36 34 52 38L59 47Q44 56 25 45Z', gold)}
            {star(24, 28, 10, snow)}
          </>
        )
      case 22:
        return (
          <>
            {path('M9 23Q32 -12 55 23', 'none')}
            {path('M10 20H54L45 56H19Z', '#98b7d3')}
            {box(6, 16, 52, 8, snow)}
            {path('M20 29L24 49H30L28 29', snow, 0)}
          </>
        )
      case 23:
        return (
          <>
            {dot(32, 32, 27, gold)}
            {dot(32, 32, 22, gold, 1)}
            {dot(32, 32, 12)}
            {dot(32, 32, 3, cream)}
            {path('M10 25L23 14L17 26L24 21M41 47L54 36L48 48', snow, 0)}
          </>
        )
      case 24:
        return (
          <>
            {box(17, 12, 30, 49)}
            {dot(32, 14, 11, cream)}
            {box(24, 28, 16, 10, mint)}
            {dot(32, 48, 5, red)}
            {path('M26 12H38M26 17H38', 'none', 2)}
          </>
        )
      case 25:
        return (
          <>
            {dot(32, 32, 27, mint)}
            {bat()}
            {dot(30, 29, 1, snow, 0)}
            {dot(34, 29, 1, snow, 0)}
          </>
        )
      case 26:
        return (
          <>
            {path('M32 9V56M10 40H52', 'none', 4)}
            {path('M8 40L18 34V46ZM48 33L57 36V44L48 46Z', gold)}
            {path('M20 34Q10 32 11 12L29 21Q36 4 45 13L54 18L45 20Q40 40 20 34Z', red)}
            {dot(39, 15, 1, ink, 0)}
          </>
        )
      case 27:
        return (
          <>
            {dot(32, 32, 28, ink)}
            {path('M45 10Q26 28 51 47Q32 59 20 37Q15 17 45 10', gold, 0)}
            {bat()}
            {star(14, 19, 5, snow)}
          </>
        )
      case 29:
        return (
          <>
            {path('M21 29Q7 7 20 7Q28 4 31 25Q35 4 43 7Q53 7 43 29C80 63 -15 67 21 29Z', cream)}
            {dot(23, 40, 2, ink)}
            {dot(40, 40, 2, ink)}
            {dot(32, 44, 2, red, 0)}
          </>
        )
      case 30:
        return (
          <>
            {path('M24 34C-1 28 19 -4 35 10Q49 22 33 33L52 52L44 57Z', gold)}
            {dot(25, 20, 9, snow, 0)}
          </>
        )
      case 31:
        return (
          <>
            {box(11, 9, 38, 34, cream)}
            {box(15, 15, 38, 34, snow)}
            {box(7, 27, 50, 29, red)}
            {box(12, 31, 40, 20, cream)}
            {path('M17 37H47M17 43H37', 'none')}
          </>
        )
      case 32:
        return (
          <>
            {path('M21 48Q7 33 10 13Q18 9 28 15L34 33L27 48Z')}
            {path('M28 43L18 18Q25 6 44 7Q50 11 47 24L56 20Q63 31 42 46Z')}
            {path('M29 12L32 24M37 10L39 22', 'none')}
            {box(18, 44, 28, 11, snow)}
          </>
        )
      case 33:
        return (
          <>
            {path('M17 42L7 26Q8 16 18 25V11Q20 4 27 12V8Q33 2 36 10Q42 6 45 13Q51 8 54 16V34L46 47H19Z')}
            {path('M27 12V22M36 10V19M45 13V23', 'none')}
            {box(18, 44, 30, 12, snow)}
            {star(34, 33, 9)}
          </>
        )
      case 34:
        return (
          <>
            {dot(32, 32, 27, snow)}
            {path('M32 20L43 28L39 41H25L21 28Z', ink)}
            {path('M32 21V6M43 28L57 23M21 28L6 23M25 41L16 53M39 41L48 53', 'none', 3)}
            {path('M14 17L23 20M12 34L21 37', 'none')}
          </>
        )
      case 35:
        return (
          <>
            {path('M24 34L8 6H22L32 20L42 6H56L40 34Z')}
            {dot(32, 40, 19, gold)}
            {path('M23 29H41Q40 42 34 42V46H39V50H25V46H30V42Q23 40 23 29Z', cream)}
          </>
        )
      case 36:
        return (
          <>
            {box(21, 5, 22, 17, gold)}
            {box(10, 14, 44, 41)}
            {box(6, 13, 52, 10)}
            {path('M12 23Q32 45 52 23', 'none')}
            {star(32, 40, 8, cream)}
          </>
        )
      case 37:
        return (
          <>
            {path('M17 44L6 31Q9 17 18 28V19Q25 -5 44 11Q56 21 46 46Z')}
            {box(15, 42, 33, 12, cream)}
            {star(33, 25, 10, snow)}
          </>
        )
      case 38:
        return (
          <>
            {dot(17, 16, 9)}
            {dot(47, 16, 9)}
            {dot(32, 46, 12)}
            {dot(32, 26, 19)}
            {dot(25, 22, 2, ink)}
            {dot(39, 22, 3, mint)}
            {dot(32, 32, 7, cream)}
            {dot(32, 29, 2, ink)}
            {dot(17, 51, 8)}
            {dot(47, 51, 8)}
          </>
        )
      case 39:
        return (
          <>
            {path('M9 11H55L60 50H4Z', gold)}
            {box(9, 17, 46, 26)}
            <text x="32" y="37" fill={snow} stroke="none" fontWeight="900" fontSize="19" textAnchor="middle">
              C.N.
            </text>
          </>
        )
    }
    function bat() {
      return path('M9 23L25 28L28 21L32 25L37 21L39 28L55 23L51 37Q42 32 32 46Q25 34 13 37Z', '#382955')
    }
  }
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <g stroke={ink} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
        {art()}
      </g>
    </svg>
  )
})
