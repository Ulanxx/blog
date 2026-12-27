import type { Subject } from "@/modules/blog/topics";

// Small screen prints. Coordinates are local to the 600 × 360 plate.
const ink = "#102b40", paper = "#fff2d6", red = "#fc5236";

function Dish() {
  return <>
    <path fill="#ffcf88" d="M0 0h600v360H0z"/>
    <circle fill={red} cx="424" cy="144" r="109"/>
    <g stroke={paper} fill="none" strokeWidth="2">
      {[52,78,104].map(r => <path key={r} d={`M${266 + r * .1} ${105 - r}a${r} ${r} 0 0 1 ${r} ${r}`}/>)}
    </g>
    <path fill="#dd6e3f" d="M0 201 74 153 189 229 353 179 441 214 555 143 600 159V360H0Z"/>
    <path fill="#9c4741" d="M0 176 94 210 200 254 281 209 397 249 600 181V360H0Z"/>
    <path fill={ink} d="M0 227Q172 204 339 284T600 265V360H0Z"/>
    <g stroke={ink} strokeWidth="10" fill="none">
      <path d="M150 242 202 155 246 254M159 215H229L185 184H214L170 213"/>
    </g>
    <g transform="translate(204 128) rotate(33)">
      <path d="M-116 0A116 75 0 0 0 116 0Z" fill={ink}/>
      <path d="M-116 0Q0 122 116 0M-82 0Q0 132 82 0M-43 0Q0 142 43 0" stroke="#587284" fill="none" strokeWidth="2"/>
      <ellipse rx="116" ry="15" fill={paper}/>
      <path d="M-91 0 0-77 88 0M0-77V6" stroke={ink} strokeWidth="4" fill="none"/>
      <circle cy="-77" r="9" fill={ink}/>
    </g>
    <path d="M0 327Q159 291 327 318T600 283M0 339Q159 303 327 330T600 295" stroke="#d9824a" fill="none" strokeWidth="2"/>
  </>;
}

function Tape() {
  return <>
    <path fill="#87bffa" d="M0 0h600v360H0z"/>
    {Array.from({ length: 18 }, (_, i) => <path key={i} d="M-20 12Q110 -50 281 42T628 12" transform={`translate(0 ${i*19})`} stroke="#3a7cce" strokeWidth="1.8" fill="none"/>)}
    <path d="M-5 255C192 406 156 119 62 182S156 358 280 294C391 236 467 372 546 264S500 64 471 147 593 196 625 115" stroke={ink} strokeWidth="11" fill="none"/>
    <g transform="rotate(-12 299 179)">
      <rect x="142" y="90" width="336" height="210" rx="15" fill="#1a4bb2"/>
      <rect x="130" y="74" width="336" height="210" rx="15" fill={ink}/>
      <rect x="148" y="93" width="300" height="137" rx="8" fill={paper}/>
      <path d="M148 154h300v50H148z" fill={red}/>
      <path d="M156 114H439M156 126H439" stroke={ink} strokeWidth="2"/>
      <rect x="191" y="139" width="214" height="78" rx="39" fill={ink}/>
      <rect x="267" y="160" width="62" height="34" rx="4" fill="#7cb6ed"/>
      {[231,365].map(x => <g key={x} transform={`translate(${x} 178)`}>
        <circle r="28" fill={paper}/><circle r="18" fill={ink}/>
        {[0,60,120,180,240,300].map(r => <path key={r} transform={`rotate(${r})`} d="M-4-21h8v10h-8z" fill={paper}/>)}
      </g>)}
      <path d="M196 284 209 241H387L400 284Z" fill="#465e70"/>
      {[229,257,339,367].map(x => <circle key={x} cx={x} cy="266" r="8" fill={ink}/>)}
    </g>
  </>;
}

function Beacon() {
  return <>
    <path fill="#72ccb6" d="M0 0h600v360H0z"/>
    <circle cx="148" cy="118" r="74" fill="#ffda81"/>
    <path fill={paper} d="M401 84 0 120V70ZM422 83 600 25V94Z"/>
    <path fill="#379b94" d="M0 153 74 183 145 176 215 199 355 180 480 196 600 166V360H0Z"/>
    <path fill="#17546a" d="M0 201H600V360H0Z"/>
    {Array.from({length: 14}, (_, i) => <path key={i} d="M0 0h600" stroke={i%3 === 0 ? paper : "#61c9bb"} strokeWidth="2" strokeDasharray="59 25 18 72 90 33" strokeDashoffset={i*i*22} transform={`translate(0 ${210+i*11})`}/>)}
    <path fill={ink} d="M88 360 207 302 279 296 324 227 452 211 498 244 600 218V360Z"/>
    <path fill={paper} d="M343 242 372 102H417L447 235Z"/>
    <path fill={red} d="M366 130 426 150 432 177 361 154ZM355 182 439 209 445 235 350 205Z"/>
    <path fill={ink} d="M363 67 394 41 427 67H420V98H437V106H352V98H369V67ZM385 243V222a10 10 0 0 1 20 0V243Z"/>
    <path fill="#ffcf69" d="M378 70H411V96H378Z"/>
    <path stroke={ink} strokeWidth="4" fill="none" d="M394 48V22M394 68V98M237 58l13 7 12-11M277 82l11 6 14-10M62 118l14 8 15-12"/>
    <path d="M201 359 297 320 339 265 397 247 317 315ZM445 265 502 257 532 279 600 246V271L527 300Z" fill="#326070"/>
  </>;
}

function Bridge() {
  return <>
    <path fill="#fae9c8" d="M0 0h600v360H0z"/>
    <circle cx="389" cy="118" r="94" fill={red}/>
    <path fill="#9cb7d2" d="M0 140 78 112 105 120 194 59 287 130 355 107 427 155 488 127 600 163V360H0Z"/>
    <path fill="#567fad" d="M0 127 135 191 261 101 334 147 363 135 481 192 600 98V360H0Z"/>
    <path fill="#214e85" d="M0 144 48 124 228 217 338 163 426 205 600 138V360H0Z"/>
    <path fill="#a1c3e4" d="M0 226H600V360H0Z"/>
    {Array.from({length: 16}, (_, i) => <path key={i} d="M118 0h341" stroke={i%2 ? paper : "#4f81ae"} strokeWidth="2" strokeDasharray="32 9 23 18 48 12" strokeDashoffset={35*i} transform={`translate(0 ${230+i*9})`}/>)}
    <path fill={ink} d="M0 200H600V360H576V300a60 60 0 0 0-120 0V360H435V300a60 60 0 0 0-120 0V360H293V300a60 60 0 0 0-120 0V360H152V300a60 60 0 0 0-120 0V360H0Z"/>
    <path fill="#143860" d="M0 165 68 202 201 282 308 360H0ZM600 176 509 248 460 275 386 360H600Z"/>
    <path fill={ink} d="M0 206 147 286 229 360H0ZM600 199 506 258 445 360H600Z"/>
    <path fill="#fc6034" d="M91 174H370Q391 174 405 196H91Z"/>
    <path stroke={paper} strokeWidth="4" d="M91 196H404M91 175H375"/>
    <path stroke={ink} strokeWidth="8" strokeDasharray="10 6" d="M102 185H388"/>
    <path stroke={ink} strokeWidth="3" fill="none" d="M191 174V198M290 174V198M0 161H424M51 161V200M171 161V200M291 161V200M411 161V200M110 43l12 7 15-11M149 64l13 6 14-10M81 65l9 4 9-6"/>
  </>;
}

function Press() {
  return <>
    <path fill="#f9b6a6" d="M0 0h600v360H0z"/>
    <path fill="#d45546" d="M0 360 600 63V360Z"/>
    <circle cx="498" cy="75" r="54" fill="#ffecaa"/>
    <path d="M116 296H460L600 242V360H259Z" fill="#973749"/>
    <path fill={ink} d="M119 272V88h34v184h279V88h34v184h21v32H99v-32zM92 67h402v30H92z"/>
    <path d="M274 48h38v99h-38zM174 131h238v28H174zM231 115h124v18H231z" fill={ink}/>
    <path d="M112 42h362M293 36v33" stroke={ink} strokeWidth="12" />
    <circle cx="112" cy="42" r="19" fill={ink}/><circle cx="474" cy="42" r="19" fill={ink}/>
    <path fill="#f8a828" d="M180 159h227v10H180z"/>
    <path fill={paper} d="M165 209h255l-66 135H99z"/>
    <path fill="#db8135" d="M197 223h184l-47 96H150z"/>
    <path fill={paper} d="M203 232h160l-39 78H164z"/>
    <path d="m191 300 60-38 19 18 29-33 21 53Z" fill="#dc9439"/>
    <ellipse cx="247" cy="250" rx="13" ry="11" fill="#dc9439"/>
    <path d="M237 177l-8 20M294 178v19M350 177l8 20" stroke={paper} strokeWidth="4"/>
  </>;
}

function Calendar() {
  return <>
    <path fill="#b5a6e4" d="M0 0h600v360H0z"/>
    <path fill="#6d60ac" d="M0 235 600 145V360H0Z"/>
    <path fill="#4c4179" d="m73 304 424-48 103-28v70l-278 62H159Z"/>
    <g transform="rotate(-8 300 180)">
      <path fill={ink} d="M139 60H434L502 306H98Z"/>
      <path fill="#ed9264" d="M423 85 473 288H392Z"/>
      <path fill={paper} d="M141 66H435L392 292H98Z"/>
      <path fill="#ff714a" d="M141 64H435L425 119H131Z"/>
      {[172,221,270,319,368,407].map(x => <g key={x}>
        <circle cx={x} cy="83" r="9" fill={ink}/>
        <path d={`M${x} 83q32-65-12-47q-9 5-9 28`} stroke={ink} strokeWidth="8" fill="none"/>
      </g>)}
      <g transform="translate(209 144) skewX(-10)" fill="none" stroke={ink} strokeWidth="19">
        <path d="M-20 27 10 6v100M49 31C46-8 119-9 113 30 108 58 50 75 50 101H124"/>
      </g>
      <path fill="#ffb35b" d="M331 292 391 234 392 292Z"/>
      <path fill="#eba4a2" d="M331 292 383 232 366 276Z"/>
    </g>
  </>;
}

function Lens() {
  return <>
    <path fill="#b6d59b" d="M0 0h600v360H0z"/>
    <path fill="#448667" d="M0 214 600 77V360H0Z"/>
    <g transform="rotate(-9 260 180)">
      <path fill="#154540" d="M99 55h342v285H99Z"/>
      <path fill="#e1be7d" d="M87 40h342v286H87Z"/>
      <path fill={paper} d="M78 27h342v286H78Z"/>
      <path stroke={ink} strokeWidth="10" d="M109 61h155m-155 23h93"/>
      {Array.from({ length: 9 }, (_, i) =>
        <path key={i} d={`M109 ${122+i*19}h${i%3===0 ? 214 : 270}`} stroke="#829483" strokeWidth="6"/>)}
    </g>
    <path d="M408 224 523 317" stroke={ink} strokeLinecap="round" strokeWidth="41"/>
    <path d="M452 260 523 317" stroke="#ffb45e" strokeLinecap="round" strokeWidth="42"/>
    <circle cx="329" cy="147" r="111" fill="#def3d0" stroke={ink} strokeWidth="16"/>
    <g transform="rotate(-9 329 147)">
      <path stroke="#73927e" strokeWidth="9" d="M265 89h127M243 117h168M243 174h168M272 202h112"/>
      <path stroke={red} strokeWidth="15" d="M237 145h183"/>
    </g>
    <path d="M248 115A88 88 0 0 1 315 62" stroke="white" strokeWidth="7" fill="none"/>
  </>;
}

const prints = { signals: Dish, replay: Tape, rollout: Beacon, retrieval: Press, memory: Calendar, grading: Lens, bridge: Bridge };

export function TopicPrint({ id }: { id: Subject | "bridge" }) {
  const Print = prints[id];
  return <svg viewBox="0 0 600 360" aria-hidden="true" width="600" height="360">
    <Print />
    <filter id={"grain-" + id}>
      <feTurbulence type="fractalNoise" baseFrequency=".63" numOctaves="3" stitchTiles="stitch"/>
      <feColorMatrix type="saturate" values="0"/>
    </filter>
    <path d="M0 0h600v360H0z" filter={`url(#grain-${id})`} opacity=".23" style={{ mixBlendMode: "multiply" }}/>
  </svg>;
}
