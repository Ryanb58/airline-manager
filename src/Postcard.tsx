import { memo, useId } from 'react'

// The same ink and paper show up in small details throughout the series.
const ivory = '#fff3cf'
const repeat = (n:number, make:(i:number)=>string) => Array.from({length:n},(_,i)=>make(i)).join('')
function Birds({x,y,s=1}:{x:number,y:number,s?:number}) {
  return <path transform={`translate(${x} ${y}) scale(${s})`} fill="#203956" d="M0 0Q7 -2 11 3Q15 -3 24 -3Q15 0 11 7Q8 2 0 0M29 -10Q34 -12 37 -9Q41 -14 47 -13Q39 -10 37 -6Q34 -9 29 -10M34 10Q39 9 41 12Q44 9 50 10Q44 11 41 15Q38 11 34 10"/>
}
function Clouds({x,y,s=1}:{x:number,y:number,s?:number}) {
  return <path transform={`translate(${x} ${y}) scale(${s})`} fill={ivory} opacity=".72" d="M0 0L55 -4Q60 -14 76 -12Q95 -38 115 -16Q141 -21 148 -8L211 -5L133 -2L177 0ZM-26 7L42 4L112 6Z"/>
}
function Sea({y,paint,sun}:{y:number,paint:string,sun:number}) {
  return <g transform={`translate(0 ${y})`}>
    <rect width="600" height={210-y} fill={paint}/>
    <path fill={ivory} opacity=".55" d={repeat(48,i=>`M${(i*113)%620-10} ${i*31%(210-y)}l${8+i*23%38} 1 -22 1Z`)}/>
    <path fill="#fff4ba" opacity=".82" d={repeat(15,i=>`M${sun-27+i*17%26} ${3*i}l${(64-i*3)} 1 -26 1Z`)}/>
  </g>
}
function Sail({x,y,s=1}:{x:number,y:number,s?:number}) {
  return <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path fill="#143855" d="M-20 -6L18 -4L12 0H-14Z"/>
    <path fill={ivory} d="M0 -43Q-3 -24 -17 -9L0 -8ZM3 -36L16 -7H3Z"/>
    <path fill="#f7633f" d="M3 -36L16 -7H9Z"/>
  </g>
}
type Props = {water:string}
function GoldenGate({water}:Props) {
  const tower = (x:number,y:number,s:number) => <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path fill="#932936" d="M-16 147L-13 0H-6V147M7 147V0H14L17 147M-20 147V139H21V147"/>
    <path stroke="#b2322a" strokeWidth="6" d="M-10 9H11M-10 28H11M-10 49H11M-10 72H11M-10 96H11M-10 117H11"/>
    <path fill="#f04c29" d="M-16 139L-13 0H-9L-10 139M7 139V0H11L13 139"/>
    <path stroke="#ffae60" strokeWidth="1.4" d="M-15 138L-13 0M7 138V0M-10 6H10M-10 25H10M-10 46H10M-10 69H10M-10 93H10"/>
  </g>
  const cable = (a:number,b:number,c:number,d:number,mid:number,n:number) =>
    <g stroke="#b7352d" fill="none">
      <path strokeWidth="2.5" d={`M${a} ${b}Q${(a+c)/2} ${mid} ${c} ${d}`}/>
      <path strokeWidth="1.15" d={repeat(n,i=>{
        const t=i/n, x=a+(c-a)*t
        return `M${x} ${b*(1-t)**2+2*mid*t*(1-t)+d*t*t}V${105+x*.053}`
      })}/>
    </g>
  return <>
    <Clouds x={-52} y={64}/><Clouds x={405} y={80} s={1.2}/><Birds x={233} y={39} s={.76}/>
    <path fill="#bd8180" d="M0 105L39 90L104 110L163 96L210 111L286 106L361 117L411 101L455 107L507 76L554 101L600 85V164H0Z"/>
    <path fill="#576580" d="M0 127L117 137L185 128L217 138H260V126H278V116H285V136H297V129H308V134H327V114H336V128H351V133H371V117H382V128H399V112H404V125H432V104H442V127H453L461 85L468 123H477V111H483V122H490V101H502V116H526V108H537V122L600 110V155H0Z"/>
    <Sea y={149} paint={water} sun={358}/>
    <path fill="#315470" d="M600 120Q565 113 525 138L468 150L600 157Z"/>
    {cable(-40,101,149,19,94,16)}{cable(149,19,423,74,180,25)}{cable(423,74,548,134,122,12)}
    <path stroke="#dd4428" strokeWidth="1.4" fill="none" d="M0 95Q86 88 139 19Q280 169 416 74Q458 116 534 133"/>
    <path fill="#772039" d="M0 102L555 134V138L0 119Z"/><path fill="#f75a32" d="M0 102L554 134V136L0 109Z"/>
    <path fill="none" stroke="#ea5432" strokeWidth="1.5" d={repeat(27,i=>`M${i*15} ${117+i*.52}l7 ${-8+i*.21}L${i*15+15} ${117.52+i*.52}`)}/>
    <path fill="#263852" d="M516 151L541 134L558 131L572 123L600 113V158Z"/>
    {tower(423,69,.58)}{tower(149,14,1)}
    <path fill="#d88c46" d="M0 109L76 120L119 149L190 159L219 181L246 191L258 210H0Z"/>
    <path fill="#24425a" d="M0 118L65 127L115 161L154 157L190 166L198 182L242 192L251 210H0Z"/>
    <Sail x={306} y={184} s={.68}/><Sail x={485} y={173} s={.39}/>
    <path fill="#093444" d="M0 210V81Q9 70 26 81Q52 78 52 91L38 99L28 98L17 114L23 131L38 138L48 129Q36 111 70 108Q85 101 100 114L113 118Q110 130 79 127L64 144L68 156L103 163Q120 149 133 167L155 172L187 208L205 210ZM46 141L57 149L60 140L72 127L57 129Z"/>
  </>
}

function Pines({x,y,s=1}:{x:number,y:number,s?:number}) {
  return <path transform={`translate(${x} ${y}) scale(${s})`} d={repeat(10,i=>{
    const h=36+i*37%68, w=h*.16
    return `M${i*17} ${-h}l${w*.73} ${h*.5}h${-w*.32}l${w*.46} ${h*.23}h${-w*.35}L${i*17+w} 2h${-2*w}l${w*.48} ${-h*.27}h${-w*.35}l${w*.46} ${-h*.23}h${-w*.32}Z`
  })}/>
}
function Alps() {
  return <>
    <Clouds x={-21} y={71}/><Clouds x={332} y={52}/>
    <path fill="#659abc" d="M0 62L55 102L113 58L171 103L225 64L306 112L397 52L432 76L467 57L511 90L563 35L600 68V168H0Z"/>
    <path fill="#ffeecc" d="M46 95L113 58L171 103L109 74L102 92L98 85L79 102L92 80ZM345 88L397 52L432 76L399 63L381 87L385 72ZM490 112L563 35L600 68L564 51L559 69L548 64L546 77Z"/>
    <path fill="#295484" d="M17 160L118 100L158 116L214 84L243 61L266 23L292 10L318 41L329 68L352 83L363 101L423 77L494 114L600 73V175Z"/>
    <path fill="#fff6df" d="M59 141L118 100L158 116L214 84L243 61L266 23L292 10L284 42L270 50L279 53L255 79L242 85L233 109L210 115L235 85L172 134L193 106L145 132L117 109ZM365 100L423 77L471 103L424 89L405 111L403 95Z"/>
    <path fill="#97c8df" d="M292 10L318 41L329 68L352 83L369 110L337 86L321 65L321 83L300 45L319 112L301 95L284 42ZM284 42L270 78L253 89L235 120L271 92L286 70L274 77L290 56ZM248 58L223 78L184 113L245 72Z"/>
    <path fill="#397e91" d="M0 74L83 113L133 121L192 145L282 117L303 128L346 119L385 126L442 114L486 120L600 91V190H0Z"/>
    <path fill="#1a5967" d="M0 102L84 125L134 151L248 165L351 145L600 105V210H0Z"/>
    <g fill="#155165"><Pines x={20} y={156} s={.45}/><Pines x={104} y={169} s={.4}/><Pines x={456} y={142} s={.3}/></g>
    <path fill="#ffc755" d="M0 136Q244 148 400 210H0Z"/>
    <path fill="#88a744" d="M0 151Q253 181 342 210H0Z"/>
    <path fill="#bed051" d="M154 210Q338 132 600 123V210Z"/>
    <path fill="#59973f" d="M160 210Q343 151 600 131V210Z"/>
    <path fill={ivory} d="M282 210Q381 185 324 178Q302 172 416 154Q326 171 339 177Q402 189 322 210Z"/>
    <path stroke="#132e43" strokeWidth="2.4" d="M166 -6L610 57M457 35L443 54V66" fill="none"/>
    <g transform="translate(443 65)">
      <path fill="#bc2731" d="M-23 0H24L29 24L23 43H-24L-29 26Z"/>
      <path fill="#fe5231" d="M-23 0H11L14 25L10 43H-24L-29 26Z"/>
      <path fill="#163549" d="M-24 -3H25V2H-24ZM-21 5H-9V22H-25ZM-6 5H8L10 22H-6ZM14 5H21L25 22H16ZM-23 43H22V46H-23Z"/>
      <path fill={ivory} d="M-29 25H28L27 29H-28Z"/>
    </g>
    <g fill="#0c3742"><Pines x={-30} y={214} s={1.25}/><Pines x={503} y={210} s={1.08}/></g>
  </>
}

function Acacia({x,y,s}:{x:number,y:number,s:number}) {
  return <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-12 0Q-5 -7 -8 -37L-11 -59L-47 -85L-68 -87L-89 -108L-64 -91L-50 -90L-59 -109L-42 -88L-13 -73L-25 -98L-49 -116L-17 -99L-5 -75L5 -99L-1 -125L10 -106L29 -122L10 -97L2 -74L21 -82L46 -110L32 -87L59 -94L67 -110L64 -96L87 -108L62 -91L22 -77L-2 -63L-1 -35L3 -6L13 0Z"/>
    <path d="M-112 -104Q-118 -116 -97 -117Q-90 -125 -77 -121Q-73 -129 -53 -125Q-60 -136 -37 -136Q-24 -146 -10 -141Q7 -148 18 -141Q46 -144 49 -134Q66 -134 67 -125Q57 -118 42 -121Q37 -113 14 -119L-17 -113Q-26 -107 -45 -113Q-40 -100 -53 -101Q-63 -94 -79 -101Q-96 -96 -112 -104M26 -104Q20 -115 54 -116Q65 -127 81 -120Q105 -122 104 -114Q124 -113 117 -101L88 -102Q73 -96 63 -103Q37 -96 26 -104"/>
  </g>
}
function Elephant({x,y,s}:{x:number,y:number,s:number}) {
  return <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path fill="#712f39" d="M18 -43L35 -36L26 -6L29 0H13ZM61 -42L78 -42L75 -19L84 -5L72 0L59 -21Z"/>
    <path fill="#2b2034" d="M3 0L8 -17C6 -39 -12 -57 12 -76Q22 -84 45 -80L67 -81Q79 -94 92 -85Q108 -84 109 -68L109 -39Q108 -9 123 -19L125 -15Q104 2 99 -44L94 -50L81 -44L72 -26L68 -5L70 0H52L55 -29Q43 -24 27 -32L22 -23L17 -6V0ZM5 -64Q-11 -47 -4 -30L-9 -22Q-16 -64 7 -71Z"/>
    <path fill="#4a253b" d="M85 -79Q66 -90 56 -74Q51 -58 76 -44Q87 -45 85 -79"/>
    <path fill={ivory} d="M94 -49Q110 -37 123 -50Q117 -33 94 -44"/>
  </g>
}
function Savanna() {
  return <>
    <path fill="#d64336" d="M0 0H230L186 12L118 14L138 20L0 29ZM600 12L455 20L505 24L340 36L600 33ZM600 51L390 62L531 66L453 72L600 69Z"/>
    <Birds x={235} y={46}/><Birds x={315} y={28} s={.58}/>
    <path fill="#e16538" d="M0 111L153 76L215 99L266 108L293 102L342 112L392 101L464 108L521 80L600 69V157H0Z"/>
    <path fill="#ad3a37" d="M0 112L170 128L241 114L330 129L424 119L490 127L550 111L600 106V159H0Z"/>
    <path fill="#ee8530" d="M0 135Q261 141 600 123V210H0Z"/>
    <g fill="#842735"><Acacia x={505} y={137} s={.28}/><Acacia x={564} y={139} s={.42}/><Acacia x={250} y={146} s={.23}/></g>
    <path fill="#b33d2a" d="M0 142L208 146L155 151L402 148L296 157L600 138V211H0Z"/>
    <Elephant x={183} y={181} s={.69}/><Elephant x={281} y={184} s={.43}/><Elephant x={351} y={184} s={1}/>
    <path fill="#4a2335" d="M0 149Q104 158 180 177Q393 191 600 152V210H0Z"/>
    <g fill="#261e32">
      <Acacia x={121} y={183} s={1.13}/>
      <path d="M0 160L230 210H0ZM600 158L347 210H600Z"/>
      <path d={repeat(64,i=>`M${(i*47)%600} 210l${-11+i*7%22} ${-10-i*17%29}l${19-i*7%22} 27Z`)}/>
    </g>
  </>
}

function Blossom({x,y,s}:{x:number,y:number,s:number}) {
  return <g transform={`translate(${x} ${y}) scale(${s})`}>
    {[0,72,144,216,288].map(a=><path key={a} transform={`rotate(${a})`} fill={x%2?'#ffe6dd':'#ff9aaa'} d="M0 1Q-10 -8 -2 -13L0 -10L2 -13Q10 -8 0 1"/>)}
    <circle r="3.2" fill="#d34263"/><circle r="1.5" fill="#ffdc76"/>
  </g>
}
function Fuji({water}:Props) {
  return <>
    <Clouds x={382} y={76} s={.84}/><Birds x={190} y={58} s={.67}/>
    <path fill="#31557f" d="M78 142Q231 119 297 38L307 40L316 38L328 40L335 38Q409 116 553 140Z"/>
    <path fill="#6486a9" d="M182 133Q259 94 297 38L302 62L277 98L313 63L319 85L352 111L296 103L260 123Z"/>
    <path fill="#fff1da" d="M244 86Q276 65 297 38L307 40L316 38L328 40L335 38Q357 63 397 87L350 67L356 81L334 61L338 74L318 56L312 69L306 59L285 86L290 66L266 86L272 72Z"/>
    <path fill="#f7b5ad" d="M318 41L335 38Q357 63 397 87L350 67L356 81L334 61L338 74L318 56L312 69Z"/>
    <path fill="#fff3d7" d="M12 83L211 80L301 85L172 89ZM333 99L520 91L600 96L388 100Z"/>
    <path fill="#263e65" d="M0 85L75 99L121 112L200 101L262 123L348 116L384 109L417 119L500 95L518 100L600 72V144H0Z"/>
    <Sea y={135} sun={415} paint={water}/>
    <path fill="#25324d" d="M0 120L184 143L210 151L0 154ZM600 109L556 130L491 147L600 150Z"/>
    <g fill="#e33926">
      <path d="M390 94H401L398 179H383ZM458 94H469L476 179H461ZM371 113H488V119H371ZM362 89H498L490 100H369ZM425 100H434V115H425Z"/>
      <path fill="#291e36" d="M354 78Q429 93 505 78L500 90Q429 100 359 90ZM383 164H399V179H382ZM460 164H476L477 179H460ZM377 178H405V181H377ZM455 178H482V181H455Z"/>
      <path opacity=".65" d="M385 182H400L394 186L407 188L380 190L391 196L385 210ZM458 182H476L462 189L479 191L465 195L470 210Z"/>
    </g>
    <path fill="#321e38" d="M0 183Q64 122 74 76L68 31L55 0H71L81 33L137 14L178 0H197L127 25L100 43L146 44L207 22L236 23L181 34L150 49L91 52L66 119L114 82L158 78L189 57L167 83L122 88L86 121L60 130L26 192L115 173L232 210H0Z"/>
    {[[19,27,3],[31,66,2],[43,53,1],[86,22,1.8],[108,46,1.1],[137,24,1.2],[147,48,.75],[151,4,1.5],[177,16,1],[202,27,1.1],[222,14,.8],[83,97,.8],[101,87,1.1],[121,78,1.2],[141,91,.8],[167,73,.9],[37,115,2],[11,133,1.5],[81,148,.7],[130,120,.52],[201,106,.4],[215,20,.53],[16,91,1.3],[67,67,1.4]].map(([x,y,s])=><Blossom key={x} x={x} y={y} s={s}/>)}
  </>
}

function Ruin({x,y,s}:{x:number,y:number,s:number}) {
  return <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path fill="#67452c" d="M26 -24L42 -41L57 -24V-17H26Z"/>
    <path fill="#ffe1a0" d="M0 0V-26L14 -42L28 -25L51 -22V-30L39 -39L43 -42L59 -26V3Z"/>
    <path fill="#95582e" d="M28 -25L59 -26V3H28Z"/>
    <path fill="#352f32" d="M9 0L11 -18H17L19 0ZM12 -26V-31H16V-26ZM33 -11L34 -21H39L40 -11ZM46 -11L47 -21H52L53 -11Z"/>
  </g>
}
function Andes() {
  return <>
    <Clouds x={389} y={55}/><Clouds x={-36} y={40} s={.7}/><Birds x={238} y={30} s={.88}/>
    <path fill="#5b9ca0" d="M0 77L45 56L73 72L151 41L168 52L204 32L223 55L250 67L305 40L405 74L445 46L486 72L555 23L600 40V165H0Z"/>
    <path fill="#fff2ce" d="M110 57L151 41L168 52L204 32L223 55L250 67L216 59L202 45L199 55L191 49L163 63L147 48ZM467 86L555 23L600 40L555 31L526 59L530 45Z"/>
    <path fill="#236674" d="M0 28L40 49L86 57L150 112L206 76L243 108L287 77L369 124L413 87L460 96L502 72L546 88L600 62V210H0Z"/>
    <path fill="#113f4e" d="M0 65L111 96L183 192L235 154L257 128L274 83L290 73L305 94L329 38L344 12L359 16L382 52L397 99L449 153L512 104L600 75V210H0Z"/>
    <path fill="#628941" d="M206 177L257 128L274 83L290 73L305 94L329 38L344 12L359 16L344 24L341 60L333 55L316 111L290 132L308 96L287 81L286 108L269 124L271 111L253 147Z"/>
    <path fill="#c3c657" d="M306 93L329 38L344 12L358 16L341 20L338 33L332 34ZM259 125L274 83L290 73L279 87L278 100Z"/>
    <path fill="#2a6660" d="M359 16L382 52L397 99L449 153L413 133L375 79L378 93L370 69L362 55L357 68Z"/>
    <path fill="#071f34" d="M0 104L98 145L156 210H0ZM600 110L484 155L438 210H600Z"/>
    <path fill="#5b792d" d="M81 210L140 148L182 142L208 111L264 109L289 130L396 144L460 176L523 210Z"/>
    <Ruin x={204} y={119} s={.64}/><Ruin x={237} y={125} s={.63}/><Ruin x={167} y={139} s={.55}/>
    <Ruin x={312} y={144} s={.57}/><Ruin x={351} y={151} s={.73}/>
    <path fill="#f8c557" d="M175 140L212 122H246L275 126L298 143L241 134Z"/>
    {Array.from({length:7},(_,i)=><g key={i} transform={`translate(${181-14*i} ${138+i*12}) scale(${1+i*.19} 1)`}>
      <path fill="#83502c" d="M0 0L75 -4L154 18V29L75 6L0 10Z"/>
      <path fill={i<3?'#d9dc51':'#a9bb36'} d="M-15 12L0 5L75 0L154 22L154 28L75 6Z"/>
      <path fill="#ffdd83" d="M0 0L75 -4L74 0L0 5Z"/>
    </g>)}
    <path fill="#f6ba56" d="M252 136L201 210H228L256 137Z"/>
    <path stroke="#98552d" strokeWidth="2.5" d={repeat(10,i=>`M${248-5*i} ${142+i*7}h${7+i*2}`)}/>
    <path fill="#153e36" d="M0 153L45 183L105 210H0ZM600 137L562 167L495 190L461 212H600Z"/>
    <path fill="#082937" d="M399 210L490 184L600 177V210ZM0 210V171L171 210Z"/>
    <Ruin x={422} y={195} s={1.29}/><Ruin x={491} y={191} s={.93}/>
    <path fill="#83962c" d="M294 210L463 188L600 197V210Z"/>
  </>
}

function Palm({x,y,s,flip=false}:{x:number,y:number,s:number,flip?:boolean}) {
  return <g transform={`translate(${x} ${y}) scale(${flip?-s:s} ${s})`}>
    <path fill="#102e38" d="M-67 158Q-25 108 -2 -3L4 -3Q-9 95 -50 161Z"/>
    <path fill="#b9713b" d="M-45 151Q-7 88 4 -3Q-5 91 -39 151Z"/>
    {[-139,-166,-206,-240,-64,-23,7,49,81].map((a,i)=><path key={a} transform={`rotate(${a}) scale(${.75+i*7%5*.08})`} fill={i%3===0?'#125550':'#06363c'} d="M-4 0Q69 -49 101 20L81 7L75 -4L77 6L61 0L55 -12L56 -1L39 -3L34 -9L35 -2Q12 -6 -4 3Z"/>)}
    <path fill="#102d35" d="M0 0Q11 -1 10 9Q6 18 0 10Q-13 21 -12 7Q-10 -4 0 0"/>
  </g>
}
function Pacific({water}:Props) {
  return <>
    <Clouds x={97} y={68}/><Clouds x={357} y={80} s={1.3}/><Birds x={330} y={35} s={.83}/>
    <path fill="#24637c" d="M178 122L248 91L264 65L282 49L296 54L311 72L327 79L345 62L363 82L374 105L447 125Z"/>
    <path fill="#37978b" d="M178 122L248 91L264 65L282 49L272 72L276 83L263 110L294 68L302 96L312 100L308 116L345 62L340 86L355 110L411 124Z"/>
    <path fill="#096456" d="M132 125Q164 114 185 116L239 98L300 115L353 96L404 115L500 125Z"/>
    <Sea y={124} paint={water} sun={202}/>
    <path fill="#a5f7d0" d="M0 167Q60 143 340 159L260 165L571 154L429 162L516 166L315 171L120 170L0 197Z"/>
    <Sail x={378} y={157} s={1}/><Sail x={261} y={134} s={.43}/>
    <path fill={ivory} d="M0 136Q108 157 218 175Q294 184 280 190Q427 177 600 148V210H0Z"/>
    <path fill="#ffcc78" d="M0 145Q117 165 182 181Q253 190 262 200Q491 184 600 156V210H0Z"/>
    <path fill="#ed9351" d="M0 171L127 185L59 182L217 210H0ZM600 175L456 200L600 192Z"/>
    <Palm x={110} y={38} s={1.03}/><Palm x={28} y={76} s={.74} flip/>
    <Palm x={491} y={57} s={.87} flip/><Palm x={568} y={17} s={1.05} flip/>
    <path fill="#043340" d="M0 210V160L30 183L16 151Q63 171 72 197L74 162L87 183L120 172L103 190L150 188L106 203L190 210ZM600 210H393L509 191L474 181L521 182L510 163L536 177Q530 150 560 143L554 170L600 147Z"/>
  </>
}

const series = [
  [GoldenGate, '#ff8165', '#ffe4a2', '#fff7c5', 358, 69, 43, '#55c9c6', '#155e89'],
  [Alps, '#1284bb', '#ffe9b6', '#ffda65', 159, 53, 35],
  [Savanna, '#c62b41', '#ffc233', '#ffef9c', 373, 75, 57],
  [Fuji, '#f78a91', '#ffe1b7', '#e6443c', 415, 58, 39, '#94cdcc', '#416896'],
  [Andes, '#38b6bd', '#ffe7a3', '#fff5ac', 169, 46, 36],
  [Pacific, '#03acca', '#f9edb9', '#fff8bf', 202, 55, 38, '#0279a3', '#38edc2'],
] as const

export function Postcard({index}:{index:number}) {
  return <Print index={index}/>
}

const Print = memo(function Print({index}:{index:number}) {
  const id = 'print'+useId().replace(/[^a-z0-9_-]/gi, '')
  const [Scene, top, bottom, sun, x, y, r, sea, shore] = series[index] ?? series[0]
  return <svg aria-hidden="true" viewBox="0 0 600 210" style={{display:'block',width:'100%',height:'auto'}}>
    <defs>
      <linearGradient id={id+'sky'} x2="0" y2="1">
        <stop stopColor={top}/><stop offset=".6" stopColor={bottom}/>
      </linearGradient>
      {sea && <linearGradient id={id+'sea'} x2="0" y2="1">
        <stop stopColor={sea}/><stop offset="1" stopColor={shore}/>
      </linearGradient>}
      <filter id={id+'paper'} colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency=".65" numOctaves="3" stitchTiles="stitch"/>
        <feColorMatrix type="saturate" values="0"/>
      </filter>
    </defs>
    <rect width="600" height="210" fill={`url(#${id}sky)`}/>
    <circle fill={sun} cx={x} cy={y} r={r}/>
    <Scene water={`url(#${id}sea)`}/>
    <rect width="600" height="210" filter={`url(#${id}paper)`} opacity=".17"/>
  </svg>
})
