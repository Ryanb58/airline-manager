import { memo, useId } from 'react'

// All coordinates in the airframe's frame of reference: nose at (0,0),
// tail at (860,-30). Wings, engines and windows share that projection.
const fleet = [
  // depth, windows, wing root, chord, near tip, far tip, tip chord
  [1.08, 8, 305, 196, 634, 46, 94],
  [.86, 21, 318, 180, 657, 62, 79],
  [.76, 22, 358, 187, 821, 249, 58],
  [.83, 26, 302, 222, 808, 240, 56],
  [1.15, 0, 294, 238, 778, 185, 70],
  [.96, 31, 295, 230, 847, 237, 42],
  [1.12, 34, 294, 249, 840, 241, 54],
  [.68, 21, 228, 529, 854, 387, 59],
  // Light aircraft have a deeper cabin and more span relative to body length.
  [1.44, 2, 269, 166, 692, -15, 122],
  [1.32, 2, 271, 201, 648, 1, 78],
  [1.23, 5, 322, 160, 712, 62, 110],
  [1.15, 6, 296, 202, 648, 48, 86],
]

type AircraftProps = {model: number; color: string}

export function Aircraft({model, color}: AircraftProps) {
  return <Airframe model={model} color={color}/>
}

// The surrounding game clock repaints often. Redraw only when the player
// changes the aircraft or its paint, with independent SVG refs per instance.
const Airframe = memo(function Airframe({model, color}: AircraftProps) {
  const key = useId().replace(/[^a-z0-9_-]/gi, '') + '-air-'
  const paint = (name: string) => `url(#${key}${name})`
  const [depth, seats, root, chord, near, far, tip] = fleet[model] ?? fleet[0]
  const prop = model < 2 || model >= 8, high = model === 1 || model === 4 || model === 8 || model === 10
  const tee = model === 1 || model === 2 || model === 11
  const cargo = model === 4, jumbo = model === 6, future = model === 7
  const piston = model === 8 || model === 9
  const single = piston || model === 10
  const commuter = model === 0 || model === 11
  const nose = jumbo || cargo
    ? 'M0 10 C0 -6 16 -18 25 -26 Q47 -65 108 -65'
    : 'M0 8 C0 -9 19 -19 36 -28 C57 -44 74 -64 136 -65'
  const lightShell = model===9
    ? 'M0 4 Q3 -25 132 -34 C210 -42 223 -92 344 -81 C418 -74 468 -39 567 -34 L861 -30 Q883 -26 863 -13 L476 63 Q395 84 246 77 Q35 71 0 27Z'
    : model===8
    ? 'M0 -5 Q9 -31 135 -32 L222 -91 Q245 -103 368 -98 Q417 -97 502 -60 L855 -33 Q886 -25 860 -10 L407 84 Q356 99 182 84 L39 63 Q0 54 0 24Z'
    : 'M0 -5 Q22 -33 139 -39 L212 -78 Q240 -89 485 -83 Q557 -82 644 -55 L856 -37 Q884 -28 860 -12 L554 69 Q512 80 201 78 L45 55 Q0 50 0 19Z'
  const shell = single ? lightShell : commuter
    ? 'M0 16 Q2 -15 76 -34 L135 -69 Q150 -79 230 -79 H480 Q560 -79 666 -54 L859 -40 Q882 -33 859 -19 L573 63 Q539 74 450 74 H180 Q4 70 0 16Z'
    : future
    ? `M-20 19 Q25 -5 131 -43 Q201 -69 292 -68 L601 -65 Q798 -53 875 -35 Q890 -23 860 -17 Q653 73 438 64 L218 58 Q32 43 -20 19Z`
    : `${nose} L603 -65 Q684 -64 767 -52 L855 -43 Q884 -37 861 -24 C803 0 678 55 608 61 Q573 65 540 65 L147 65 C55 64 0 42 0 8Z`
  const livery = 'M-22 7 Q14 34 128 29 C333 24 449 56 628 15 C708 -3 729 -63 812 -65 L912 -64 V68 H-22Z'
  const gradient = (name: string, stops: [number,string,number?][], x2=0, y2=1) =>
    <linearGradient key={name} id={key+name} x2={x2} y2={y2}>
      {stops.map(([at, c, alpha=1]) => <stop key={at} offset={at} stopColor={c} stopOpacity={alpha}/>)}
    </linearGradient>
  const shades = <>
    {gradient('ivory', [[0,'#bfcee1'], [.036,'#ecf5ff'], [.16,'white'], [.3,'white'], [.47,'#e9f3ff'], [.6,'#c1d5ef'], [.79,'#809cc3'], [.93,'#425e86'], [1,'#263954']])}
    {gradient('belly', [[0,'#7abaff',.5],[.18,'white',.2],[.43,'white',0],[.66,'#06185a',.04],[.85,'#061851',.56],[.94,'#051b49',.68],[1,'#adcfff',.22]])}
    {gradient('metal', [[0,'#95abc4'], [.15,'#e7efff'], [.31,'white'], [.56,'#95abc9'], [.74,'#3d5068'], [.91,'#1e2c47'], [1,'#acbbd4']])}
    {gradient('glass', [[0,'#6399c7'], [.22,'#244b72'], [.56,'#0e2648'], [.84,'#081634'], [1,'#254369']], .23)}
    {gradient('fin', [[0,'white',.25],[.42,'#8bcfff',0],[.77,'#011a60',.17],[1,'#030f3b',.46]], .25)}
    {gradient('wing', [[0,'#5f7290'], [.2,'#a8bfda'], [.52,'#e8f0fc'], [.81,'white'], [1,'#cfddf0']], .3)}
    {gradient('back', [[0,'#f8fcff'], [.25,'#e1ebfb'], [.68,'#a2b6d2'], [1,'#4b6084']], .12)}
    {gradient('pod', [[0,'#133b85',.43],[.085,'white',.28],[.235,'#90daff',.44],[.34,'#8fd4ff',.08],[.54,'#133281',0],[.68,'#001348',.25],[.88,'#001131',.79],[1,'#72aaff',.46]])}
    {gradient('carbon', [[0,'#526580'], [.3,'#13243f'], [1,'#040e24']])}
    {gradient('intake', [[0,'#516484'], [.22,'#d5e4f8'], [.39,'white'], [.62,'#a8b7ca'], [.83,'#657f9f'], [1,'#d7e3fc']], .26)}
    {gradient('fan', [[0,'#081120'], [.4,'#050e22'], [.7,'#172849'], [1,'#556780']])}
    {gradient('aqua', [[0,'#46caff'], [.42,'#a3fbff'], [.7,'#17d9ff'], [1,'#1186ea']])}
    {gradient('satin', [[0,'#365c82',.06],[.38,'white',.05],[.55,'#49729c',.09],[.68,'#4772a4',.24],[.925,'white',.13],[1,'#14345e',.1]],1,0)}
    {gradient('wingLight', [[0,'white',.04],[.21,'white',.6],[.29,'white',.07],[.7,'#6287ae',.23],[1,'#203951',.4]],1,.14)}
    <radialGradient id={key+'shadow'}><stop stopColor="#021a46" stopOpacity=".65"/><stop offset="1" stopColor="#09234f" stopOpacity="0"/></radialGradient>
    <radialGradient id={key+'dome'} cx=".26" cy=".26" r=".74"><stop stopColor="white"/><stop offset=".35" stopColor="#b1c6da"/><stop offset=".78" stopColor="#425472"/><stop offset="1" stopColor="#101d37"/></radialGradient>
    <radialGradient id={key+'nose'} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(30 -10) scale(140 62)"><stop stopColor="white"/><stop offset=".42" stopColor="white" stopOpacity=".73"/><stop offset="1" stopColor="white" stopOpacity="0"/></radialGradient>
    <clipPath id={key+'shell'}><path d={shell}/></clipPath>
  </>

  const windowRow = (count:number, top:number, start:number, end:number, size:number) => {
    const step = (end-start)/(count-1)
    return Array.from({length:count}, (_,i) => {
      if ((jumbo || count>23) && (i===Math.floor(count*.52) || i===Math.floor(count*.86))) return null
      return <rect key={i} x={start+i*step} y={top-(i/count)**7*6} width={size} height={size*1.46} rx={size*.48} fill={paint('glass')} stroke="#f5faff" strokeWidth="1.8"/>
    })
  }
  const door = (x:number) => <g transform={`translate(${x} -3)`}>
    <rect width="30" height="61" x="-15" y="-26" rx="8" fill="none" stroke="#7a94b9" strokeWidth="2"/>
    <rect x="-5" y="-8" width="10" height="14" rx="4" fill={paint('glass')}/>
    <rect x="-9" y="12" width="8" height="2.5" rx="1" fill="#69809e"/>
  </g>
  const stripe = 'M-5 8 Q192 38 440 12 L865 -44 V100 H-5Z'
  const lightBody = <g>
    <path d={shell} fill={paint('ivory')} stroke="#829aba" strokeWidth="2"/>
    <g clipPath={paint('shell')}>
      <path d={stripe} fill="currentColor"/>
      <path d={stripe} fill={paint('belly')}/>
      <path d="M2 31 Q149 69 398 32 L746 -20 Q172 86 2 31Z" fill="white"/>
      <path d="M40 4 Q230 31 440 4 L732 -26 Q280 34 40 4Z" fill="currentColor"/>
      {single && <>
        <path d="M113 -39 Q133 11 114 77" fill="none" stroke="#526989" strokeWidth="2" opacity=".55"/>
        <path d="M52 -11 h10 l-6 20 H46Z M68 -11 h10 L72 9 H62Z M84 -11 h10 L88 9 H78Z" fill={paint('carbon')}/>
      </>}
      <g transform={single ? undefined : 'translate(-37 0) scale(.81 .94)'}>
        <g fill={paint('glass')} stroke="#eef7ff" strokeWidth="4" strokeLinejoin="round">
          <path d={model===9 ? 'M144 -29 Q190 -61 258 -69 L225 -11 Q166 -11 144 -29Z' : 'M139 -31 L211 -76 L231 -74 L211 -10 Q161 -11 139 -31Z'}/>
          <path d={model===9 ? 'M266 -69 Q310 -78 348 -67 L335 -9 L234 -11Z M356 -65 Q411 -55 455 -25 Q463 -13 439 -12 L344 -9Z'
            : 'M239 -74 H311 L314 -15 Q315 -5 303 -5 L220 -9Z'}/>
          {model===8 && <path d="M322 -74 H367 Q394 -73 422 -35 Q430 -19 410 -11 L324 -5Z"/>}
        </g>
        <path d="M158 -29 L207 -61 L196 -42Z M246 -58 L295 -63 L240 -27Z" fill="#a5e2ff" opacity=".36"/>
        <path d="M215 -8 L211 55 Q213 68 230 68 H305 Q324 68 323 49 V-4" fill="none" stroke="#344f76" strokeWidth="2" opacity=".6"/>
        <rect x="288" y="4" width="21" height="5" rx="2" fill="#324b69"/>
      </g>
      {!piston && Array.from({length:seats}, (_,i) => {
        const width = single ? 48 : model===11 ? 39 : 32
        return <rect key={i} x={(single?329:230)+i*(width+12)} y="-47" width={width} height="44" rx={single?9:15} fill={paint('glass')} stroke="white" strokeWidth="3"/>
      })}
      {high && <path d="M286 -101 H511 L595 15 L354 1Z" fill="#153766" opacity=".21"/>}
      {!high && <ellipse cx="435" cy="60" rx="203" ry="37" fill={paint('shadow')}/>}
    </g>
  </g>
  const body = single || commuter ? lightBody : <g transform={`scale(1 ${depth})`}>
    <path d={shell} fill={paint('ivory')} stroke="#99aecb" strokeWidth="1.25"/>
    <g clipPath={paint('shell')}>
      <path d={shell} fill={paint('nose')}/>
      <path d={livery} fill="currentColor"/>
      <path d={livery} fill={paint('belly')}/>
      <path d="M386 36 C558 31 643 20 730 -21 Q609 47 386 36Z" fill="white" opacity=".73"/>
      <path d={shell} fill={paint('satin')} opacity=".74"/>
      <path d="M0 -7 Q16 7 40 8 Q234 -13 541 -11 L717 -26 Q716 -11 630 -2 L95 17 Q9 20 0 -7Z" fill="white" opacity=".24"/>
      <path d="M22 33 Q61 54 138 56 L498 58 Q558 58 640 38 Q536 72 475 72 H118Z" fill="#0b255d" opacity=".16"/>
      <path d="M7 0 Q27 19 98 23 Q42 26 17 14Z" fill="white" opacity=".8"/>
      <path d="M38 -28 C23 -16 32 31 66 52" fill="none" stroke="#7490af" strokeWidth="1.5" opacity=".44"/>
      <path d="M56 -30 Q121 -51 204 -49 L512 -48 Q295 -47 140 -41 Q84 -39 56 -30Z" fill="white"/>
      <path d="M162 -65 L162 67 M570 -65 L570 60" stroke="#577699" strokeWidth="1.25" opacity=".1"/>
      {cargo ? <g fill="none" stroke="#8da7c4" strokeWidth="2">
        <rect x="211" y="-42" width="109" height="72" rx="8"/>
        <rect x="536" y="-42" width="92" height="68" rx="8"/>
        <path d="M232 22 h19 m30 0 h19 M550 17 h19 m29 0 h19" strokeWidth="4"/>
        <path d="M232 -22 L255 -7 L232 8 H254 L277 -7 L254 -22Z M261 -22 L284 -7 L261 8 H283 L306 -7 L283 -22Z" fill="currentColor" stroke="none"/>
        {door(171)}
      </g> : <>
        {future && <>
          <path d="M263 -19 Q335 -40 682 -31 L620 -3 L302 1Z" fill="#142b4b"/>
          <path d="M263 -19 Q335 -40 678 -31 Q326 -30 263 -19Z" fill={paint('aqua')}/>
        </>}
        {windowRow(seats, jumbo ? 2 : future ? -23 : -10,
          future ? 312 : 213, 589,
          future ? 8 : Math.min(17, 265/seats))}
        {jumbo && windowRow(30,-22,209,604,8)}
        {!future && door(171)}
        {!future && !jumbo && model!==2 && door(632)}
      </>}
      <g transform={future ? 'translate(96 0) scale(1.3 1)' : jumbo || cargo ? 'translate(-6 -4) scale(.95 1.01)' : 'scale(1.045 1.08)'}>
        <path d="M26 -25 Q43 -40 66 -40 L111 -29 L130 -11 L121 1 Q87 0 66 -4 Q46 -12 26 -25" fill="#8aa9cf" opacity=".45"/>
        <path d="M27 -29 Q37 -38 49 -40 L44 -24 L30 -25Z M53 -41 Q63 -42 83 -36 L78 -7 Q57 -13 48 -22Z M88 -35 L111 -30 L123 -8 Q122 -4 116 -4 L83 -6Z M116 -28 Q132 -24 137 -11 L132 -6 L128 -7Z" fill={paint('glass')}/>
        <path d="M34 -31 L46 -37 L39 -31Z M55 -39 Q65 -40 80 -34 L79 -30 L54 -34Z M90 -33 L107 -28 L111 -21 L89 -26Z" fill="#aceaff" opacity=".6"/>
        <path d="M58 -18 Q72 -28 79 -26 L78 -7Z M91 -7 L108 -29 L120 -12Z" fill="#b6ffff" opacity=".095"/>
        <circle cx="141" cy="4" r="2.5" fill="#5680a1"/>
      </g>
      {high && <path d={`M${root} -44 l30 33 l210 17 l-30 -50Z`} fill="#315589" opacity=".18"/>}
      {jumbo && <path d="M20 -18 Q80 -6 155 -8 H599 Q540 -2 154 -3 Q80 -2 20 -18Z" fill="#6588b7" opacity=".25"/>}
      {!high && <ellipse cx="445" cy="43" rx="196" ry="30" fill={paint('shadow')}/>}
    </g>
    {!future && <>
      <path d="M241 -65 L244 -74 H249 L256 -65Z M572 -65 L577 -72 H581 L592 -65Z" fill={paint('back')}/>
      <path d="M202 65 L214 77 H218 L219 65Z" fill="#35537b"/>
    </>}
  </g>

  const tailplane = (front:boolean) => {
    const d = front ? 'M700 -21 L877 64 Q890 70 948 65 L829 -25Z' : 'M704 -26 L656 -111 Q665 -116 706 -114 L831 -32Z'
    return <g transform={tee ? 'translate(80 -107) scale(.92 .36)' : `translate(0 ${17-17*depth})`}>
      <path d={d} fill="#536b92" transform="translate(0 4)" stroke="#536b92" strokeWidth="3"/>
      <path d={d} fill={paint(front?'wing':'back')} stroke="#adbfda" strokeWidth="1.5"/>
      {front && <>
        <path d="M787 -19 L933 63 H889 L805 16Z" fill="#aabedc" opacity=".65"/>
        <path d="M824 -19 L946 65 L924 53 L874 53 L894 46Z" fill="currentColor"/>
      </>}
    </g>
  }
  const rudder = 'M668 -54 Q693 -58 722 -81 L792 -131 Q798 -136 810 -136 H865 Q874 -136 875 -129 L858 -42 C813 -24 749 -3 680 3 Q720 -20 720 -32 Q712 -47 668 -54Z'
  const fin = <g transform={single ? 'translate(-85 24) scale(1.1 1.43)' : `translate(0 ${21-21*depth}) scale(1 .93)`}>
    <path d={rudder} fill="currentColor"/>
    <path d={rudder} fill={paint('fin')}/>
    <path d="M692 -59 Q727 -86 788 -130 L774 -113 Q725 -70 692 -59Z" fill="#95deff" opacity=".33"/>
    {future && <path d="M860 -136 L869 -136 L852 -42 L844 -39Z" fill={paint('aqua')}/>}
    <path d="M668 -54 Q693 -58 722 -81 L792 -131 Q798 -136 810 -136 H861" fill="none" stroke="#b9e4ff" strokeWidth="3"/>
    <path d="M853 -135 L831 -45" stroke="#061a52" strokeWidth="1.5" opacity=".32"/>
    <g transform={tee ? 'translate(72 11) scale(.91 .93)' : undefined}>
      <path d="M748 -73 Q763 -78 776 -76 Q808 -108 858 -120 Q815 -101 797 -75 Q805 -76 826 -81 Q806 -67 772 -58 Q764 -68 748 -73Z" fill="white"/>
      <path d="M796 -80 Q812 -97 845 -105 L818 -89Z" fill="white" opacity=".82"/>
    </g>
  </g>

  const wingY = single ? (high ? model===8 ? -94 : -81 : 49) : high ? -51 : future ? 9 : 34
  const wing = (front:boolean) => {
    const x = front ? near : far
    // Project both halves of a straight wing along the same chord midpoint axis.
    const straight = single || commuter
    const span = x + tip/2 - (root + chord/2)
    const t = straight ? wingY + span * (high ? .72 : .78)
      : front ? (prop?243:270) : (prop?-224:future?-172:-182)
    const a = front || straight ? wingY : high ? -60*depth : 1
    // Interpolate the foils at the wing root, half-span and tip. Each
    // stripe follows the same curve as its control surface.
    const control = (f:number) => (root + x + f*(chord+tip))/2 +
        (straight ? 0 : future ? (front?184:68)*(1-1.72*f) : prop ? -13+22*f : front ? -38+20*f : 15-60*f)
    const station = (f:number, p:number) => (1-p)**2*(root+chord*f) +
        2*p*(1-p)*control(f) + p**2*(x+tip*f)
    const strip = (f:number, g:number) =>
      `M${root+chord*f} ${a} Q${control(f)} ${(a+t)/2} ${x+tip*f} ${t}
       H${x+tip*g} Q${control(g)} ${(a+t)/2} ${root+chord*g} ${a}Z`
    const path = strip(0,1)
    const cut = (f:number) => `${station(f,.92)} ${a+(t-a)*.92}`
    const winglet = front ? `M-6 -5 Q22 0 44 -35 L60 -35 Q58 -18 ${tip} 1 Q17 6 -6 -5Z`
      : `M-1 1 Q11 -7 12 -36 H27 L${tip} 1Z`
    return <g>
      {front && !future && !prop && [.42,.62,.8].map(p =>
        <path key={p} transform={`translate(${station(1,p)} ${a+(t-a)*p})`} d="M-16 -7 Q8 -10 28 5 Q3 9 -16 -3Z" fill={paint('metal')}/>
      )}
      <path d={path} transform="translate(0 3)" fill="#4b6186" stroke="#4b6186" strokeWidth="3" strokeLinejoin="round"/>
      <path d={path} fill={paint(front ? 'wing' : 'back')} stroke="#9ab3cf" strokeWidth="1.5"/>
      <path d={path} fill={paint('wingLight')} opacity=".38"/>
      <path d={strip(.78,1)} fill="#8ba6c7" opacity=".35"/>
      <path d={strip(.77,.785)+' '+strip(.16,.17)} fill="#6f8fb2" opacity=".74"/>
      <path d={strip(.025,.074)} fill="white" opacity=".87"/>
      {future && <>
        <path d={strip(.69,.73)} fill={paint('aqua')}/>
        <path d={strip(.73,.91)} fill="currentColor"/>
        <path d={strip(.73,.91)} fill={paint('fin')}/>
      </>}
      {[.42,.62,.8].map(p => <path key={p} d={`M${station(0,p)} ${a+(t-a)*p} H${station(1,p)}`} stroke="#547599" strokeWidth="1.55" opacity=".42"/>)}
      <path d={`M${x} ${t} h${tip} L${cut(1)} L${cut(0)}Z`} fill="currentColor"/>
      {straight && <path d={`M${x} ${t} q${tip*.25} ${front?12:-12} ${tip*.65} ${front?10:-10} Q${x+tip} ${t+(front?9:-9)} ${x+tip} ${t}Z`} fill="currentColor"/>}
      {!prop && <g transform={`translate(${x} ${t})`}>
        <path d={winglet} fill="currentColor"/>
        <path d={winglet} fill={paint('fin')}/>
        <path d={front?'M3 -4 Q30 -4 44 -35':'M0 0 Q11 -7 12 -36'} stroke="#d6efff" strokeWidth="2" fill="none"/>
      </g>}
      <circle cx={x+4} cy={t} r="3" fill={front?'#ff634d':'#71ffd3'}/>
      {high && front && <path d={`M${root-14} ${a-4} Q${root+25} ${a-21} ${root+chord} ${a-6} L${root+chord+9} ${a+8} Q${root+30} ${a-4} ${root+16} ${a+10}Z`} fill={paint('back')}/>}
    </g>
  }
  const propeller = (x:number, y:number, back:boolean) => {
    const blades = model===0 ? 5 : model===8 ? 2 : model===9 ? 3 : model===10 ? 4 : 6
    return <g transform={`translate(${x} ${y}) scale(${back?.9:1})`}>
    <ellipse cx="177" cy="20" rx="85" ry="26" fill={paint('shadow')} opacity=".5"/>
    <path d="M0 -34 Q83 -42 171 -27 Q220 -20 246 3 Q183 35 16 40 Q-29 39 0 -34Z" fill="currentColor"/>
    <path d="M0 -34 Q83 -42 171 -27 Q220 -20 246 3 Q183 35 16 40 Q-29 39 0 -34Z" fill={paint('pod')}/>
    <path d="M42 -36 Q72 -6 46 36 M128 -31 Q147 -12 143 25" fill="none" stroke="#061639" strokeWidth="1.7" opacity=".45"/>
    <path d="M63 -33 Q147 -34 199 -12 Q135 -28 63 -25Z" fill="white" opacity=".56"/>
    <path d="M50 10 Q60 1 93 8 L101 19 Q51 26 50 10Z" fill={paint('metal')}/>
    <path d="M155 10 H164 M167 10 H176 M179 10 H188" stroke="#082146" strokeWidth="3.5" opacity=".66"/>
    <ellipse cx="98" cy="14" rx="5" ry="7" fill="#05142a"/>
    <ellipse cy="3" rx="24" ry="37" fill={paint('metal')}/>
    <ellipse cy="5" rx="20" ry="32" fill={paint('glass')}/>
    <g transform="translate(-10) scale(.62 1)">
      <circle r="92" fill="#516ca0" fillOpacity=".035" stroke="white" strokeOpacity=".32" strokeWidth="2"/>
      {Array.from({length:blades},(_,i) => <g key={i} transform={`rotate(${i*(360/blades) + (back ? 29: -18)})`}>
        <path d="M0 -14 L-9 -90 Q-37 -85 -48 -75Z" fill="#203350" opacity=".092"/>
        <path d="M-7 -10 C-8 -35 -17 -69 -10 -91 L0 -91 Q15 -85 14 -56 L7 -11Z" fill={paint('carbon')}/>
        <path d="M-10 -90 H1 L7 -84 H-11Z" fill="#deeafa"/>
        <path d="M-12 -79 H10" stroke="#5b9eff" strokeWidth="4"/>
        <path d="M-5 -27 Q-2 -65 -10 -87 L-12 -60Z" fill="#a9c6e9" opacity=".3"/>
      </g>)}
    </g>
    <path d="M-6 -19 C9 -9 4 19 -8 20 Q-29 17 -37 3 Q-39 -15 -6 -19Z" fill={paint('dome')}/>
    <path d="M-29 -7 Q-24 -15 -15 -14 Q-13 -11 -15 -8Z" fill="white" opacity=".65"/>
  </g>
  }
  const turbofan = (x:number, y:number, size:number, mounted=false) => {
    const cowling = 'M0 -53 C23 -57 69 -54 106 -46 Q130 -14 110 43 C89 52 48 56 0 53Z'
    return <g transform={`translate(${x} ${y}) scale(${size})`}>
      {!mounted && <path d="M39 -34 Q96 -79 131 -62 L221 -39 L126 -13Z" fill={paint('metal')}/>}
      <path d="M105 -22 Q154 -20 181 0 Q161 18 126 19Z" fill={paint('metal')}/>
      <path d="M74 -41 L138 -36 L154 -30 Q162 6 153 29 L115 40 L71 33Z" fill={paint('metal')}/>
      <path d="M137 -35 Q148 -8 139 33" fill="none" stroke="#0a1c30" strokeWidth="3"/>
      <path d={cowling} fill="currentColor"/>
      <path d={cowling} fill={paint('pod')}/>
      <path d="M84 -50 Q115 2 85 49 M23 -54 Q61 -39 57 11 Q52 50 29 54" fill="none" stroke="#002460" strokeWidth="2" opacity=".52"/>
      <path d="M41 -38 Q72 -47 104 -33 Q76 -37 47 -31Z" fill="white" opacity=".7"/>
      <path d="M100 13 H108" stroke="#f9fcff" strokeWidth="3"/>
      {model===5 && <path d="M77 2 Q86 3 93 -7 L100 -9 Q98 1 85 5 L90 7 L79 9Z" fill="white"/>}
      <ellipse rx="38" ry="53.2" fill={paint('intake')}/>
      <ellipse cx="-3" rx="30.5" ry="45" fill={paint('fan')}/>
      <g transform="translate(-1 0) scale(.65 1)">
        {Array.from({length:15},(_,i) => <path key={i} transform={`rotate(${i*24})`} d="M0 -10 Q-7 -28 -19 -35 L-13 -38 Q-2 -30 3 -10Z" fill="#a4b7cd" opacity={.23+Math.sin(i*.419)*.12}/>)}
        <circle r="12" fill={paint('dome')}/>
      </g>
      <path d="M-31 -21 Q-18 -57 4 -49" fill="none" stroke="white" strokeWidth="4" strokeLinecap="round"/>
    </g>
  }
  const ramjet = 'M0 -35 Q129 -40 204 -29 L258 0 L179 35 L10 42Z'
  const ramjets = (front:boolean) => <g transform={front?'translate(506 105)':'translate(339 -78) scale(.83)'}>
    <path d="M109 -29 H225 L263 -22 L266 21 L226 28 H109Z" fill={paint('metal')}/>
    <path d={ramjet} fill="currentColor"/>
    <path d={ramjet} fill={paint('pod')}/>
    <path d="M66 -28 L187 -32 L227 -12Z" fill="white" opacity=".67"/>
    <path d="M47 8 L151 5 L216 -4 L161 13 L45 17Z" fill={paint('aqua')}/>
    <path d="M0 -35 Q-25 -32 -23 22 Q-19 42 10 42 L51 39 L73 -34Z" fill={paint('metal')}/>
    <path d="M0 -31 Q-24 -16 -17 28 Q-15 36 3 36 L48 35 L67 -29Z" fill={paint('fan')}/>
    <path d="M-6 23 H36 L53 -29" fill="none" stroke={paint('aqua')} strokeWidth="5"/>
    <path d="M2 -28 L19 35 H27 L14 -28Z" fill={paint('metal')}/>
    <path d="M100 -33 Q105 -14 88 39" stroke="#0c1f48" strokeWidth="2" opacity=".4" fill="none"/>
  </g>
  const engines = (front:boolean) => {
    switch(model) {
      case 0: case 1: return front ? propeller(344, high?65:119,false) : propeller(105,-103,true)
      case 2: return front ? turbofan(646,8,.69,true) : turbofan(548,-58,.6,true)
      case 3: return front ? turbofan(325,142,.86) : turbofan(174,-83,.77,true)
      case 4: return front ? <>{turbofan(367,68,.76)}{turbofan(545,170,.76)}</> : <>{turbofan(139,-137,.68,true)}{turbofan(178,-65,.68,true)}</>
      case 5: return front ? turbofan(366,166,1.16) : turbofan(149,-93,1.03,true)
      case 6: return front ? <>{turbofan(342,118,.84)}{turbofan(530,191,.84)}</> : <>{turbofan(155,-134,.75,true)}{turbofan(194,-62,.75,true)}</>
      case 7: return ramjets(front)
      case 8: case 9: case 10: return front ? <g transform="translate(7 15) scale(.56 1.16)">{propeller(0,0,false)}</g> : undefined
      case 11: return front ? propeller(326, 92, false) : propeller(148, -80, true)
    }
  }
  const wheel = (x:number,y:number) => <g transform={`translate(${x} ${y})`}>
    <ellipse rx="23" ry="26" fill={paint('carbon')}/>
    <ellipse cx="5" rx="11" ry="14" fill={paint('metal')}/>
    <path d="M-29 0 Q-19 -45 43 -9 L58 -2Z" fill={paint('ivory')} stroke="#7892b1" strokeWidth="2"/>
    <path d="M-26 -7 Q-17 -19 43 -5Z" fill="currentColor"/>
  </g>
  const fixedGear = single && model!==9 && <>
    <path d="M94 47 L80 127 M289 56 L368 175 M271 56 L232 110" fill="none" stroke="#415a7d" strokeWidth="13"/>
    <path d="M90 47 L76 127 M285 56 L364 175 M267 56 L228 110" fill="none" stroke="#dae8f8" strokeWidth="7"/>
    {wheel(79,129)}{wheel(368,175)}{wheel(232,110)}
  </>
  const pose = piston ? 'translate(171 268) rotate(-9) scale(.74)'
    : single ? 'translate(143 270) rotate(-9) scale(.79)'
    : model===11 ? 'translate(79 273) rotate(-9) scale(.89)'
    : model===0 ? 'translate(43 268) rotate(-9) scale(.96)'
    : 'translate(28 273) rotate(-9)'
  return <svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="0 0 1000 440" width="100%" style={{display:'block',color:color||'#1663ec'}}>
    <defs>{shades}</defs>
    <g fill={paint('shadow')} opacity=".39" transform={single?'translate(125 85) scale(.75)':undefined}>
      <ellipse cx="489" cy="339" rx="461" ry="54" transform="rotate(-5 489 339)"/>
      <ellipse cx="520" cy="348" rx="272" ry="45" transform="rotate(12 520 348)"/>
    </g>
    <g transform={pose}>
      {!prop && engines(false)}
      {wing(false)}
      {prop && engines(false)}
      {!tee && !future && tailplane(false)}
      {fixedGear}
      {body}
      {fin}
      {tee && tailplane(false)}
      {!future && tailplane(true)}
      {single && high && <g transform={`translate(${root-10} 73)`}>
        <path d="M0 0 L280 -9" stroke="#466188" strokeWidth="13"/>
        <path d="M0 -3 L280 -12" stroke="#e2efff" strokeWidth="8"/>
      </g>}
      {wing(true)}
      {engines(true)}
    </g>
  </svg>
})
